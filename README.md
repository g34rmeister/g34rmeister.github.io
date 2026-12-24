# Gerald Lê — Personal Portfolio & Projects

Personal developer portfolio hosted on GitHub Pages. Built with semantic HTML5, modern CSS variables, and vanilla JavaScript.

🔗 **Live Site:** [https://g34rmeister.github.io](https://g34rmeister.github.io)

## 🛠️ Tech Stack
* **Markup & Styling:** HTML5, CSS3 (JetBrains Mono, Custom Variables, Flexbox/Grid)
* **Scripts:** Vanilla JS (zero-dependency, no jQuery)
* **Icons:** Font Awesome 5 (self-hosted)
* **Fonts:** JetBrains Mono (self-hosted WOFF2: vietnamese, latin-ext, latin)
* **Deployment:** GitHub Pages

## 📁 Repository Structure
* `index.html` - Homepage
* `about.html` - Biography & technical skills
* `affiliations.html` - Academic & work experience
* `portfolio.html` - Software & automation projects
* `project-sample.html` - Sample project case study template
* `resume.html` - Interactive CV viewer (self-hosted PDF)
* `contact.html` - Direct contact channels
* `robotics.html` - robOSStics course hub (honors research project)
* `robotics-intro.html` / `robotics-programming.html` / `robotics-oss.html` / `robotics-ros.html` / `robotics-ethics.html` / `robotics-control.html` / `robotics-vision.html` / `robotics-networks.html` / `robotics-maintenance.html` / `robotics-capstone.html` / `robotics-mobile.html` - Chapter overview pages for Chapters 1 to 11 (Intro to Robotics, Robot Programming, How to Contribute to Open Source, ROS, Ethics and Safety, Electronics and Control Basics, Machine Vision, Industrial Networks, Maintenance and Troubleshooting, Capstone Projects, and Mobile Robots and Navigation)
* `robotics-<chapter>-<n>.html` - Lessons (7, 8, 5, 9, 5, 10, 6, 6, 6, 4 and 4 per chapter)
* `robotics-start-here.html` - Start Here: a guided path through nine lessons to a first issue. Its stops are `startPath` in `scripts/site_manifest.json`; times come from the lessons, check marks from the reader's saved progress
* `robotics-how-to-contribute.html` - How to Contribute to a Robotics Project: every step on one page, and the rules of ROS 2, MoveIt 2, Nav2, ros2_control and Gazebo compared
* `robotics-oss-map.html` - Robotics Open-Source Map: the open-source projects the lessons use, with license, code location and how to start contributing
* `robotics-teaching.html` - Using this in a class: chapter order, times and quiz sizes
* `robotics-glossary.html` - Glossary of every key term, rendered from `assets/js/glossary-data.js`
* `robotics-method.html` - How This Course Was Made: sources policy, where AI tools helped draft lessons, and the review steps. Every lesson's References heading links to it
* `robotics-quiz.html` - Chapter quizzes (`robotics-quiz.html?chapter=N`), rendered from the course data
* `assets/js/course-data.js` - The course as data: chapters, lessons, learning objectives and key terms (plus `quizCounts`, generated). Update it whenever a lesson is added, renamed or rewritten
* `assets/js/quiz/ch<N>.js` - Chapter N's quiz questions, loaded on demand by `learning.js` (a lesson page loads only its own chapter's file; the quiz page loads the requested one). Bump `version` in `course-data.js` when you change questions: it is the cache-busting query on these files
* `assets/js/glossary-data.js` - One-sentence definitions for every key term in the course data; add one whenever a lesson adds a key term
* `assets/js/widgets-core.js` - What all the simulators share; every lesson with one loads it first, and then only the files it needs
* `assets/js/widgets.js` - The simulators and calculators (37 of them, for example `pwm` in 6.2, `pid` in 6.4, `fov` in 7.1 and `vlan` in 8.6), mounted on any `<div data-widget="...">`. `scripts/test_widgets.js` finds and tests all of them
* `assets/js/widgets-practice.js` - Four where you decide something and find out why: which ROS tool shows it (4.5), would this pull request pass (3.3), find the fault (9.4), teach a robot by showing it (4.11)
* `assets/js/widgets-3d.js` - The eight 3D ones (robot arm, robot types, frames, pallet builder, safety cell, Arduino Uno, pinhole camera, mobile robot) and their small WebGL 2 renderer, with a 2D fallback and no libraries. Only the lessons that have one load it
* `scripts/build_pdfs.js` - One PDF per chapter (lessons, quiz, answers). `.github/workflows/chapter-pdfs.yml` rebuilds them when the course changes and keeps them on the release `pdf`
* `assets/js/extras.js` - The daily review on the course home, and the link and QR code that move progress to another device (loaded by `learning.js` when someone asks for them)
* `assets/js/learning.js` - Lesson objectives, "mark as complete" progress (stored in the browser), hub progress marks, quizzes, the search box in the navbar and drawer (press `/`), and the `window.RISEBot` hook for the phase 2 AI tutor
* `404.html` - Custom not-found page
* `robots.txt` / `sitemap.xml` / `site.webmanifest` - SEO & crawler metadata
* `assets/` - CSS, JS, fonts, webfonts
* `images/` - WebP imagery & brand logo
* `assets/resume/` - Self-hosted resume PDF
* `scripts/export_standalone_thesis.ps1` - Exports the thesis hub (`robotics*.html` + assets) into a self-contained `dist-thesis/` folder (gitignored build output, safe to delete and regenerate)

## 🧭 SEO, Accessibility & Maintenance Notes
* Page `<head>` blocks share one convention: standardized `<title>`, canonical URL, Open Graph / Twitter Card tags, `theme-color`, and `color-scheme`. Keep them in sync when adding pages, and add the new URL to `sitemap.xml`.
* Footers use `<span data-build-date>` for the "last updated" stamp. `assets/js/main.js` and `assets/js/robotics.js` auto-refresh it from `document.lastModified` at runtime — edit the span text only as a no-JS fallback.
* Every page has exactly one `<h1>` (hero/banner headline). Subpage banners use `<h1>` styled like the old `<h2>` — do not demote them.
* The portfolio filter bar uses `role="group"` with `aria-pressed` on each button (managed by `initPortfolioFilters` in `assets/js/main.js`). Preserve those attributes when editing filters.

## 🤖 Phase 2: plugging in an AI tutor
The course is ready for an interactive tutor without changing the lesson pages:
* `window.RISEBot.getLessonContext()` returns the current chapter and lesson, its objectives and key terms, the lesson's plain text, and the learner's progress. That is the context to send to the model.
* `window.RISEBot.registerTutor((slot, context) => { ... })` shows the empty `#rise-tutor-slot` panel on lesson pages and hands it to the tutor to render its chat UI.
* `document` fires `rise:ready`, `rise:lesson-complete` and `rise:quiz-submitted` (with each answer and the lesson it tests), so a tutor can react, for example by offering help on the lessons behind wrong answers.
* `window.RISEBot.course` is the whole course from `assets/js/course-data.js`; a chapter's questions are in `window.RISEBot.course.quizzes[N]` once that chapter's quiz file has loaded (lesson and quiz pages of that chapter load it).

A GitHub Pages site cannot hold an API key, so the tutor's model calls need a small backend or proxy; the page only talks to that.

## 📄 License
- **Course text** (the robOSStics lessons, chapter pages, quizzes and glossary): [Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0)](LICENSE-CONTENT.txt). You may share and adapt it, including commercially, if you give credit and share your adaptations under the same license.
- **Code** (scripts, `assets/js/` course scripts and widgets, workflows): [Apache License 2.0](LICENSE).
- **Photos** (`assets/img/`): real photographs from Wikimedia Commons. Each keeps its own licence (public domain, CC0, CC BY or CC BY-SA), shown with its author under the photo. [`docs/images.json`](docs/images.json) lists the source, author and licence of every photo. The course's CC BY-SA licence does not cover them.
- **Site template:** based on [TXT by HTML5 UP](https://html5up.net), licensed under [Creative Commons Attribution 3.0](LICENSE-HTML5UP.txt).
- **KaTeX** (MIT license) is vendored unchanged under [`assets/vendor/katex/`](assets/vendor/katex/) to draw the formulas in the lessons.
- **Pyodide** (Mozilla Public License 2.0; Python itself under the PSF license) is vendored unchanged under [`assets/vendor/pyodide-314.0.8/`](assets/vendor/pyodide-314.0.8/) to run the lessons' Python programs in the reader's browser.
- Quoted material, figures and screenshots from cited sources belong to their owners and are used under their own terms.