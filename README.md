# README Previewer

A lightweight Markdown previewer built using HTML, CSS, and JavaScript.

This project provides a clean split-screen interface for writing and previewing Markdown in real time. It supports LaTeX mathematical rendering, dark mode, PDF export, local autosave, and opening Markdown files directly from your system.

---

## Features

- Live Markdown Preview
- GitHub-style Markdown Rendering
- LaTeX Mathematical Rendering using KaTeX
- Inline and Block Mathematical Equations
- Support for Fractions, Matrices, Integrals, and Summations
- Support for Standard and Double-Escaped LaTeX Delimiters
- Dark Mode
- Export Preview as PDF
- Open Local Markdown Files
- Local Autosave using localStorage
- Responsive Split-Screen Layout
- Clean Minimal UI

---

---

## Mathematical Rendering

README Previewer supports LaTeX mathematical expressions using KaTeX, making it useful for technical documentation, academic writing, research papers, and mathematical notes.

### Supported Syntax

| Format              | Delimiters  |
| ------------------- | ----------- |
| Inline Math         | `$...$`     |
| Block Math          | `$$...$$`   |
| LaTeX Inline Math   | `\(...\)`   |
| LaTeX Block Math    | `\[...\]`   |
| Escaped Inline Math | `\\(...\\)` |
| Escaped Block Math  | `\\[...\\]` |

### Examples

#### 1. Inline Equation

**Input:**

```latex
$E=mc^2$
```

**Output:**

$E=mc^2$

#### 2. Block Equation

**Input:**

```latex
$$
\frac{a+b}{c+d}
$$
```

**Output:**

$$
\frac{a+b}{c+d}
$$

#### 3. Summation

**Input:**

```latex
\[
\sum_{i=1}^{n}x_i
\]
```

**Output:**

$$
\sum_{i=1}^{n}x_i
$$

#### 4. Integration

**Input:**

```latex
\[
\int_0^1 x^2\,dx=\frac{1}{3}
\]
```

**Output:**

$$
\int_0^1 x^2\,dx=\frac{1}{3}
$$

#### 5. Matrix

**Input:**

```latex
\[
\begin{bmatrix}
1 & 2 \\
3 & 4
\end{bmatrix}
\]
```

**Output:**

$$
\begin{bmatrix}
1 & 2 \\
3 & 4
\end{bmatrix}
$$

All supported mathematical expressions are rendered in real time alongside regular Markdown.

---

## Screenshots

### Light Mode

![Light Mode](screenshots/light-mode.png)

### Dark Mode

![Dark Mode](screenshots/dark-mode.png)

---

## Tech Stack

## Tech Stack

- HTML5
- CSS3
- JavaScript
- [Marked.js](https://marked.js.org/) - Markdown parsing
- [KaTeX](https://katex.org/) - LaTeX mathematical rendering
- LocalStorage API - Local content persistence
- GitHub Pages - Web deployment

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
- An internet connection is required to load external CDN dependencies.
- Some advanced LaTeX commands may not be supported by KaTeX.
- Mathematical rendering is limited to supported LaTeX expressions and is not a complete LaTeX document compiler.

Desktop-specific improvements are planned for the Electron version.

---

## Future Improvements

- Electron Desktop Version
- Better Local Image Support
- Drag & Drop Markdown Files
- Syntax Highlighting
- Keyboard Shortcuts
- Mermaid Diagram Rendering
- HTML Export
- Synchronized Editor and Preview Scrolling
- Word and Character Counter
- Offline Support
- HTML Sanitization for Secure Markdown Rendering

---

## Author

- **Ayush Butala**
