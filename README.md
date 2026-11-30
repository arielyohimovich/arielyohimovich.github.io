# 🚀 Ariel Yohimovich — Personal Portfolio Website

Welcome to the repository of my personal portfolio website! Designed with a dark neon WebGL fluid animation, clean glassmorphism UI, and direct access to my software engineering resume, LinkedIn, GitHub projects and the courses I teach.

**Software Engineer | AI Engineer | AI Software Developer | AI Fullstack Engineer | Lecturer**

<p align="center"><img src="assets/images/me.png" width="200" alt="Ariel Yohimovich"></p>


---

## 👋 About Me

I am a **Software Engineer**, **AI Engineer**, **AI Software Developer**, **AI Fullstack Engineer** and **Lecturer** with over 5 years of experience spanning product development and technical education.

* **Full-Stack Engineering:** Experienced in shipping production mobile and web apps end-to-end (React, React Native, Node.js, Express, MongoDB, PostgreSQL, TypeScript, Docker, Kubernetes, CI/CD).
* **Education & Mentorship:** Built and taught a modern full-stack curriculum to hundreds of students, guiding many into industry roles and elite tech military units (Mamram).
* **Courses I Teach:** AI Business Automation with n8n, AI Business Automation with Make, AI Developer (building software with Claude Code), Python and Java. All are listed on the site's Courses page.
* **AI/ML:** Self-taught in machine learning fundamentals, token optimization, prompt engineering, and integrating daily AI tools into production and teaching workflows.
* **AI-Powered Development:** Building and shipping products with AI-first tools: Claude AI, Claude Code, Base44 and Google AI Studio, from idea to production.
* **AI Automation:** Designing AI-powered business automations with n8n and Make: AI agents with tools and memory, RAG, webhooks and APIs, Google Workspace, and Telegram, WhatsApp and Slack bots, running in production.
* **Continuous Learning:** Always learning: I keep up with new AI tools, models and engineering practices, and bring what I learn straight into my products and my teaching.

---

## 🏆 Highlight: Legitdex

[**Legitdex**](https://legitdex.base44.app) is an AI-powered social platform for trading-card collectors that I designed and built. Snap a photo of a card and AI identifies it, scores how likely it is to be authentic, and estimates its market value; collectors can then add it to their collection or sell it in a community marketplace.

**It reached 100+ users in under 3 weeks from its MVP launch.**

Built with: Base44, AI Vision, TCGdex API, Hebrew / English (RTL).

---


## 🛠️ Tech Stack & Technologies Used

### Website Tech Stack

* **HTML5 & CSS3:** Responsive layout, Glassmorphism design, custom animations.
* **JavaScript (ES6+) & WebGL2:** A real-time ink-in-water fluid simulation that reacts to the mouse and touch, shared by all pages, with reduced-motion support.
* **Built with:** Claude Code.

### Primary Engineering Stack (CV Highlights)

* **Languages:** JavaScript, TypeScript, Python, C#, C, Java.
* **Frontend:** React, React Native, HTML5, CSS3, SCSS.
* **Backend:** Node.js, Express, MongoDB, PostgreSQL, Authentication & Authorization (JWT).
* **DevOps & Tools:** Docker, Kubernetes, AWS (EC2), GitHub Actions, Jenkins, CI/CD pipelines, Postman, Puppeteer.
* **AI Tools & ML:** Claude AI, Claude Code, Base44, Google AI Studio, GitHub Copilot, Prompt Engineering, AI Agents, RAG, Token Optimization.
* **AI Automation:** n8n, Make.


---

## 📂 Project Structure

The pages stay in the root (GitHub Pages serves `index.html` from there); styles, scripts and media live in folders. All paths are relative, so the site works both on GitHub Pages and when opened locally.

```text
.
├── index.html                  # Home page
├── portfolio.html              # Portfolio / projects page
├── courses.html                # Courses page
├── Ariel_Yohimovich_CV.pdf     # Resume (kept in the root so existing direct links keep working)
├── README.md
├── .gitignore                  # Keeps macOS .DS_Store files out of the repo
├── css/
│   ├── style.css               # Home page styles (dark mode & glassmorphism)
│   └── portfolio.css           # Portfolio and Courses page styles
├── js/
│   ├── fluid.js                # WebGL ink-in-water background (shared by all pages)
│   └── portfolio.js            # Click-to-play project videos
└── assets/
    ├── images/                 # Profile photo and project thumbnails
    │   └── courses/            # Course thumbnails
    └── videos/                 # Project demo videos (MP4)
