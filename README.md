# README Previewer

A lightweight markdown previewer built using HTML, CSS, and JavaScript.

This project provides a clean split-screen interface for writing and previewing Markdown in real time. It also supports dark mode, PDF export, local autosave, and opening markdown files directly from your system.

---

## Features

- Live Markdown Preview
- GitHub-style Markdown Rendering
- Dark Mode
- Export Preview as PDF
- Open Local Markdown Files
- Local Autosave using localStorage
- Responsive Split-Screen Layout
- Clean Minimal UI

---

## Screenshots

### Light Mode

![Light Mode](screenshots/light-mode.png)

### Dark Mode

![Dark Mode](screenshots/dark-mode.png)

---

## Tech Stack

- HTML
- CSS
- JavaScript
- Marked.js

---

## How to Run

1. Clone the repository

```bash
git clone https://github.com/Ayush-Butala/readme-previewer.git
```

2. Open the project folder

3. Run `index.html`

---

## Project Structure

```txt
README-Previewer/
│
├── index.html
├── style.css
├── script.js
├── screenshots/
│   ├── light-mode.png
│   └── dark-mode.png
├── Testing/
│   └── sample.md
├── LICENSE
└── README.md
```

---

## Current Limitations

- Local image rendering is limited in browser mode because of browser security restrictions.
- Saving directly to the same opened file is not supported in the browser version.

These features are planned for the Electron desktop version.

---

## Future Improvements

- An Electron desktop version is planned for future releases.
- Better Local Image Support
- Drag & Drop Markdown Files
- Syntax Highlighting
- Keyboard Shortcuts

---

## Author

- **Ayush Butala**
