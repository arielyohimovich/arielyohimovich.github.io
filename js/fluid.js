/*
 * Ink-in-water background: a compact WebGL2 fluid simulation drawn on <canvas id="fluid-canvas">.
 * Approach based on Pavel Dobryakov's WebGL-Fluid-Simulation (MIT license):
 * https://github.com/PavelDoGreat/WebGL-Fluid-Simulation
 *
 * Fails silently (plain page background) when reduced motion is requested,
 * or when WebGL2 / EXT_color_buffer_float are unavailable.
 */
(() => {
  'use strict';

  const canvas = document.getElementById('fluid-canvas');
  if (!canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const SMALL_OR_TOUCH = window.matchMedia('(max-width: 768px), (pointer: coarse)').matches;
  const CONFIG = {
    SIM_RESOLUTION: 128,
    DYE_RESOLUTION: SMALL_OR_TOUCH ? 512 : 640,
    PRESSURE_ITERATIONS: 20,
    PRESSURE_CLEAR: 0.8,
    CURL: 20,
    VELOCITY_DISSIPATION: 1.5,
    DYE_DISSIPATION: 1.0,
    MAX_DT: 0.033,
    SPLAT_FORCE: 3800,
    VELOCITY_RADIUS: 0.0022,
    DYE_RADIUS: 0.0016,
    DYE_INTENSITY: 0.3,
    HUE_STEP: 0.004,
    MAX_DPR: 2,
  };

  const gl = canvas.getContext('webgl2', {
    alpha: true, depth: false, stencil: false, antialias: false, preserveDrawingBuffer: false,
  });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return;

  // ---------- shaders ----------
  const HEADER = '#version 300 es\nprecision highp float;\nprecision highp sampler2D;\n';

  const baseVertex = `#version 300 es
    precision highp float;
    in vec2 aPosition;
    out vec2 vUv, vL, vR, vT, vB;
    uniform vec2 texelSize;
    void main () {
      vUv = aPosition * 0.5 + 0.5;
      vL = vUv - vec2(texelSize.x, 0.0);
      vR = vUv + vec2(texelSize.x, 0.0);
      vT = vUv + vec2(0.0, texelSize.y);
      vB = vUv - vec2(0.0, texelSize.y);
      gl_Position = vec4(aPosition, 0.0, 1.0);
    }`;

  const FRAG = {
    clear: `
      in vec2 vUv; out vec4 fragColor;
      uniform sampler2D uTexture; uniform float value;
      void main () { fragColor = value * texture(uTexture, vUv); }`,

    splat: `
      in vec2 vUv; out vec4 fragColor;
      uniform sampler2D uTarget; uniform float aspectRatio; uniform vec3 color; uniform vec2 point; uniform float radius;
      void main () {
        vec2 p = vUv - point;
        p.x *= aspectRatio;
        vec3 splat = exp(-dot(p, p) / radius) * color;
        fragColor = vec4(texture(uTarget, vUv).xyz + splat, 1.0);
      }`,

    advection: `
      in vec2 vUv; out vec4 fragColor;
      uniform sampler2D uVelocity; uniform sampler2D uSource;
      uniform vec2 texelSize; uniform float dt; uniform float dissipation;
      void main () {
        vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * texelSize;
        fragColor = texture(uSource, coord) / (1.0 + dissipation * dt);
      }`,

    divergence: `
      in vec2 vUv, vL, vR, vT, vB; out vec4 fragColor;
      uniform sampler2D uVelocity;
      void main () {
        float L = texture(uVelocity, vL).x;
        float R = texture(uVelocity, vR).x;
        float T = texture(uVelocity, vT).y;
        float B = texture(uVelocity, vB).y;
        vec2 C = texture(uVelocity, vUv).xy;
        if (vL.x < 0.0) { L = -C.x; }
        if (vR.x > 1.0) { R = -C.x; }
        if (vT.y > 1.0) { T = -C.y; }
        if (vB.y < 0.0) { B = -C.y; }
        fragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
      }`,

    curl: `
      in vec2 vUv, vL, vR, vT, vB; out vec4 fragColor;
      uniform sampler2D uVelocity;
      void main () {
        float L = texture(uVelocity, vL).y;
        float R = texture(uVelocity, vR).y;
        float T = texture(uVelocity, vT).x;
        float B = texture(uVelocity, vB).x;
        fragColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
      }`,

    vorticity: `
      in vec2 vUv, vL, vR, vT, vB; out vec4 fragColor;
      uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
      void main () {
        float L = texture(uCurl, vL).x;
        float R = texture(uCurl, vR).x;
        float T = texture(uCurl, vT).x;
        float B = texture(uCurl, vB).x;
        float C = texture(uCurl, vUv).x;
        vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
        force /= length(force) + 0.0001;
        force *= curl * C;
        force.y *= -1.0;
        vec2 velocity = texture(uVelocity, vUv).xy + force * dt;
        velocity = clamp(velocity, -1000.0, 1000.0);
        fragColor = vec4(velocity, 0.0, 1.0);
      }`,

    pressure: `
      in vec2 vUv, vL, vR, vT, vB; out vec4 fragColor;
      uniform sampler2D uPressure; uniform sampler2D uDivergence;
      void main () {
        float L = texture(uPressure, vL).x;
        float R = texture(uPressure, vR).x;
        float T = texture(uPressure, vT).x;
        float B = texture(uPressure, vB).x;
        float divergence = texture(uDivergence, vUv).x;
        fragColor = vec4((L + R + B + T - divergence) * 0.25, 0.0, 0.0, 1.0);
      }`,

    gradientSubtract: `
      in vec2 vUv, vL, vR, vT, vB; out vec4 fragColor;
      uniform sampler2D uPressure; uniform sampler2D uVelocity;
      void main () {
        float L = texture(uPressure, vL).x;
        float R = texture(uPressure, vR).x;
        float T = texture(uPressure, vT).x;
        float B = texture(uPressure, vB).x;
        vec2 velocity = texture(uVelocity, vUv).xy - vec2(R - L, T - B);
        fragColor = vec4(velocity, 0.0, 1.0);
      }`,

    display: `
      in vec2 vUv; out vec4 fragColor;
      uniform sampler2D uTexture;
      void main () {
        vec3 c = texture(uTexture, vUv).rgb;
        c = c / (1.0 + max(c.r, max(c.g, c.b)) * 0.35);
        vec3 bg = vec3(8.0, 7.0, 12.0) / 255.0; // #08070c, the site background
        fragColor = vec4(bg + c * (1.0 - bg), 1.0);
      }`,
  };

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  }

  function createProgram(fragSource) {
    const vs = compile(gl.VERTEX_SHADER, baseVertex);
    const fs = compile(gl.FRAGMENT_SHADER, HEADER + fragSource);
    if (!vs || !fs) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.bindAttribLocation(program, 0, 'aPosition');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    const uniforms = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(program, i).name;
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    return { program, uniforms };
  }

  const programs = {};
  for (const name of Object.keys(FRAG)) {
    programs[name] = createProgram(FRAG[name]);
    if (!programs[name]) return; // shader support missing: keep the plain background
  }

  // ---------- full-screen quad ----------
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);
  gl.disable(gl.BLEND);

  function blit(target) {
    if (target) {
      gl.viewport(0, 0, target.width, target.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    } else {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  }

  function use(p) { gl.useProgram(p.program); return p.uniforms; }

  // ---------- framebuffers (RGBA16F, linear, clamp-to-edge) ----------
  function createFBO(width, height) {
    gl.activeTexture(gl.TEXTURE0);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return {
      texture, fbo, width, height, complete,
      texelSize: [1 / width, 1 / height],
      attach(unit) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); return unit; },
      destroy() { gl.deleteTexture(texture); gl.deleteFramebuffer(fbo); },
    };
  }

  function createDoubleFBO(width, height) {
    const pair = {
      read: createFBO(width, height),
      write: createFBO(width, height),
      swap() { const t = pair.read; pair.read = pair.write; pair.write = t; },
      destroy() { pair.read.destroy(); pair.write.destroy(); },
    };
    pair.width = width; pair.height = height; pair.texelSize = pair.read.texelSize;
    pair.complete = pair.read.complete && pair.write.complete;
    return pair;
  }

  // Resolution on the short side, scaled by aspect ratio on the long side.
  function getResolution(resolution) {
    let aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
    if (aspect < 1) aspect = 1 / aspect;
    const min = Math.round(resolution);
    const max = Math.round(resolution * aspect);
    return gl.drawingBufferWidth > gl.drawingBufferHeight
      ? { width: max, height: min }
      : { width: min, height: max };
  }

  let velocity, dye, divergence, curl, pressure;

  function initFramebuffers() {
    [velocity, dye, divergence, curl, pressure].forEach(f => f && f.destroy());
    const sim = getResolution(CONFIG.SIM_RESOLUTION);
    const dyeRes = getResolution(CONFIG.DYE_RESOLUTION);
    velocity = createDoubleFBO(sim.width, sim.height);
    dye = createDoubleFBO(dyeRes.width, dyeRes.height);
    divergence = createFBO(sim.width, sim.height);
    curl = createFBO(sim.width, sim.height);
    pressure = createDoubleFBO(sim.width, sim.height);
    return [velocity, dye, divergence, curl, pressure].every(f => f.complete);
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.MAX_DPR);
    const width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width === width && canvas.height === height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  }

  resizeCanvas();
  if (!initFramebuffers()) return; // half-float render targets not supported

  // ---------- input ----------
  const pending = []; // pointer moves, each becomes one splat at the start of the next frame
  let last = null;    // previous pointer position in CSS pixels
  let hueT = 0;       // triangle-wave phase, 0..2

  function onMove(x, y) {
    if (last) pending.push({ x, y, px: last.x, py: last.y });
    last = { x, y };
  }

  window.addEventListener('mousemove', e => onMove(e.clientX, e.clientY));
  window.addEventListener('touchstart', e => {
    if (e.touches.length) last = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  window.addEventListener('touchmove', e => {
    if (e.touches.length) onMove(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  // Avoid a huge jump when the pointer re-enters the window somewhere else
  document.documentElement.addEventListener('mouseleave', () => { last = null; });
  window.addEventListener('blur', () => { last = null; });

  function hsvToRgb(h, s, v) {
    const i = Math.floor(h * 6), f = h * 6 - i;
    const p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
    switch (((i % 6) + 6) % 6) {
      case 0: return [v, t, p];
      case 1: return [q, v, p];
      case 2: return [p, v, t];
      case 3: return [p, q, v];
      case 4: return [t, p, v];
      default: return [v, p, q];
    }
  }

  function nextColor() {
    hueT = (hueT + CONFIG.HUE_STEP) % 2;
    const hue = hueT < 1 ? hueT : 2 - hueT; // triangle wave over the full hue range
    return hsvToRgb(hue, 1, 1).map(c => c * CONFIG.DYE_INTENSITY);
  }

  function splat(target, x, y, color, radius) {
    const u = use(programs.splat);
    gl.uniform1i(u.uTarget, target.read.attach(0));
    gl.uniform1f(u.aspectRatio, canvas.width / canvas.height);
    gl.uniform2f(u.point, x, y);
    gl.uniform3f(u.color, color[0], color[1], color[2]);
    gl.uniform1f(u.radius, radius);
    blit(target.write);
    target.swap();
  }

  function applySplats() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const aspect = canvas.width / canvas.height;
    const radiusScale = Math.max(aspect, 1);
    for (const m of pending) {
      // UV space (0-1), y flipped
      const x = m.x / w, y = 1 - m.y / h;
      let dx = (m.x - m.px) / w, dy = -(m.y - m.py) / h;
      if (aspect < 1) dx *= aspect; // keep the push isotropic on non-square screens
      if (aspect > 1) dy /= aspect;
      splat(velocity, x, y, [dx * CONFIG.SPLAT_FORCE, dy * CONFIG.SPLAT_FORCE, 0], CONFIG.VELOCITY_RADIUS * radiusScale);
      splat(dye, x, y, nextColor(), CONFIG.DYE_RADIUS * radiusScale);
    }
    pending.length = 0;
  }

  // ---------- simulation step ----------
  function step(dt) {
    let u;

    u = use(programs.curl);
    gl.uniform2fv(u.texelSize, velocity.texelSize);
    gl.uniform1i(u.uVelocity, velocity.read.attach(0));
    blit(curl);

    u = use(programs.vorticity);
    gl.uniform2fv(u.texelSize, velocity.texelSize);
    gl.uniform1i(u.uVelocity, velocity.read.attach(0));
    gl.uniform1i(u.uCurl, curl.attach(1));
    gl.uniform1f(u.curl, CONFIG.CURL);
    gl.uniform1f(u.dt, dt);
    blit(velocity.write);
    velocity.swap();

    u = use(programs.divergence);
    gl.uniform2fv(u.texelSize, velocity.texelSize);
    gl.uniform1i(u.uVelocity, velocity.read.attach(0));
    blit(divergence);

    u = use(programs.clear);
    gl.uniform1i(u.uTexture, pressure.read.attach(0));
    gl.uniform1f(u.value, CONFIG.PRESSURE_CLEAR);
    blit(pressure.write);
    pressure.swap();

    u = use(programs.pressure);
    gl.uniform2fv(u.texelSize, velocity.texelSize);
    gl.uniform1i(u.uDivergence, divergence.attach(0));
    for (let i = 0; i < CONFIG.PRESSURE_ITERATIONS; i++) {
      gl.uniform1i(u.uPressure, pressure.read.attach(1));
      blit(pressure.write);
      pressure.swap();
    }

    u = use(programs.gradientSubtract);
    gl.uniform2fv(u.texelSize, velocity.texelSize);
    gl.uniform1i(u.uPressure, pressure.read.attach(0));
    gl.uniform1i(u.uVelocity, velocity.read.attach(1));
    blit(velocity.write);
    velocity.swap();

    u = use(programs.advection);
    gl.uniform2fv(u.texelSize, velocity.texelSize);
    gl.uniform1i(u.uVelocity, velocity.read.attach(0));
    gl.uniform1i(u.uSource, velocity.read.attach(0));
    gl.uniform1f(u.dt, dt);
    gl.uniform1f(u.dissipation, CONFIG.VELOCITY_DISSIPATION);
    blit(velocity.write);
    velocity.swap();

    gl.uniform1i(u.uVelocity, velocity.read.attach(0));
    gl.uniform1i(u.uSource, dye.read.attach(1));
    gl.uniform1f(u.dissipation, CONFIG.DYE_DISSIPATION);
    blit(dye.write);
    dye.swap();
  }

  function render() {
    const u = use(programs.display);
    gl.uniform1i(u.uTexture, dye.read.attach(0));
    blit(null);
  }

  // ---------- loop ----------
  let rafId = null;
  let lastTime = 0;
  let alive = true;

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    const dt = Math.min((now - lastTime) / 1000, CONFIG.MAX_DT);
    lastTime = now;
    if (resizeCanvas() && !initFramebuffers()) { stop(); alive = false; return; }
    applySplats();
    step(dt);
    render();
  }

  function start() {
    if (rafId !== null || !alive) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stop(); pending.length = 0; last = null; } else start();
  });
  canvas.addEventListener('webglcontextlost', () => { stop(); alive = false; });

  start();
})();
