# 🚀 Ariel Yohimovich — Personal Portfolio Website

Welcome to the repository of my personal portfolio website! Designed with a dark neon WebGL fluid animation, clean glassmorphism UI, and direct access to my software engineering resume, LinkedIn, and GitHub projects.

![Portfolio Preview](assets/images/me.png)


---

## 👋 About Me

I am a **Software Engineer**, **Full-Stack Curriculum Author**, and **Lecturer & Project Mentor** with over 5 years of experience spanning product development and technical education. 

* **Full-Stack Engineering:** Experienced in shipping production mobile and web apps end-to-end (React, React Native, Node.js, Express, MongoDB, TypeScript, Docker, Kubernetes, CI/CD).
* **Education & Mentorship:** Built and taught a modern full-stack curriculum to hundreds of students, guiding many into industry roles and elite tech military units (Mamram).
* **AI/ML:** Self-taught in machine learning fundamentals, token optimization, prompt engineering, and integrating daily AI tools into production and teaching workflows.

---


## 🛠️ Tech Stack & Technologies Used

### Website Tech Stack

* **HTML5 & CSS3:** Responsive layout, Glassmorphism design, custom animations.
* **JavaScript (ES6+) & HTML5 Canvas:** Interactive WebGL-inspired particle/fluid physics simulation reacting to user cursor and touch events.

### Primary Engineering Stack (CV Highlights)

* **Languages:** JavaScript, TypeScript, Python, C#, C, Java.
* **Frontend:** React, React Native, HTML5, CSS3, SCSS.
* **Backend:** Node.js, Express, MongoDB, Authentication & Authorization (JWT).
* **DevOps & Tools:** Docker, Kubernetes, AWS (EC2), GitHub Actions, Jenkins, CI/CD pipelines, Postman, Puppeteer.
* **AI Tools & ML:** Claude, GitHub Copilot, Prompt Engineering, Token Optimization.


---

## 📂 Project Structure

The pages stay in the root (GitHub Pages serves `index.html` from there); styles, scripts and media live in folders. All paths are relative, so the site works both on GitHub Pages and when opened locally.

```text
.
├── index.html                  # Home page
├── portfolio.html              # Portfolio / projects page
├── Ariel_Yohimovich_CV.pdf     # Resume (kept in the root so existing direct links keep working)
├── README.md
├── css/
│   ├── style.css               # Home page styles (dark mode & glassmorphism)
│   └── portfolio.css           # Portfolio page styles
├── js/
│   ├── fluid.js                # WebGL ink-in-water background (shared by both pages)
│   └── portfolio.js            # Click-to-play project videos
└── assets/
    ├── images/                 # Profile photo and project thumbnails
    └── videos/                 # Project demo videos (MP4)
