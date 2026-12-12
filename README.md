# JSON-Driven Personal Portfolio Website

**Author:** Adrian Jul S. Marañon
**Course:** IT 110 – Final Project
**GitHub repository:** https://github.com/YOUR-USERNAME/YOUR-REPO   <!-- TODO: replace -->
**Live site:** https://YOUR-USERNAME.github.io/YOUR-REPO/            <!-- TODO: replace -->

## Description
A personal portfolio website whose content (profile, about, skills, projects, education, contact and social links) comes entirely from `data/portfolio.json`. `index.html` only contains semantic section placeholders; `js/script.js` fetches the JSON and builds the page with DOM manipulation.

## Technologies
HTML5 · CSS3 (Flexbox, Grid, media queries, CSS variables) · Vanilla JavaScript (fetch, async/await, DOM) · JSON · GitHub Pages

## Features
- JSON → `fetch()` → `response.ok` check → `response.json()` → DOM rendering
- Loading spinner and a visible error message with a "Try again" button
- 5 rendered data arrays: skills, projects, education, social links, interests
- Dark / light theme toggle (remembered with localStorage)
- Responsive hamburger menu for small screens
- Project category filter (buttons generated from the JSON data)
- Live project search
- Active navigation highlighting while scrolling
- Back-to-top button
- Semantic HTML (`header`, `nav`, `main`, `section`, `article`, `footer`), skip link, visible focus styles

## Project structure
```
index.html
README.md
data/portfolio.json
css/style.css
js/script.js
images/ (profile.jpg, project1-5.jpg)
screenshots/ (desktop.png, mobile.png)
```

## Run locally
`fetch()` does not work from `file://`. Start a local server in this folder:
```
python -m http.server 8000
```
then open http://localhost:8000.

## Data-driven test
Open `data/portfolio.json`, add a new object to the `projects` array
(`title`, `category`, `year`, `description`, `image`, `imageAlt`, `technologies`, `link`), save, and refresh.
The new card (and its category filter button) appears without touching the HTML or JavaScript.

## Screenshots
| Desktop | Mobile |
|---|---|
| ![Desktop](screenshots/desktop.png) | ![Mobile](screenshots/mobile.png) |
