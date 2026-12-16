const editor = document.querySelector(".editor");
const preview = document.querySelector(".preview");
const pdfBtn = document.querySelector(".pdf-button");
const toggleBtn = document.querySelector(".dark-theme");
const fileInput = document.getElementById("fileInput");
const openFileBtn = document.getElementById("openFileBtn");
const savedTheme = localStorage.getItem("theme");
const divider = document.querySelector(".divider");

// Editor mode controls
const markdownModeBtn = document.getElementById("markdownMode");
const latexModeBtn = document.getElementById("latexMode");

// Restore the previously selected mode
let currentMode =
    localStorage.getItem("editorMode") === "latex"
        ? "latex"
        : "markdown";

// Default editor content
const defaultContent = {
    markdown: `# Welcome

Start typing markdown here...`,

    latex: String.raw`\documentclass{article}

\begin{document}

\section{Welcome}

Start typing LaTeX here.

\[
E=mc^2
\]

\end{document}`
};

// Separate storage keys
const storageKeys = {
    markdown: "md",
    latex: "latex"
};

if (savedTheme === "dark") {
    document.body.classList.add("dark");
}

// Markdown settings
marked.setOptions({
    breaks: true,
    gfm: true
});

// LaTeX mathematical rendering
marked.use({
    extensions: [
        {
            name: "blockMath",
            level: "block",

            start(src) {
                return src.match(/\\{1,2}\[|\$\$/)?.index;
            },

            tokenizer(src) {
                const match = src.match(
                    /^(?:\\{1,2}\[([\s\S]+?)\\{1,2}\]|\$\$([\s\S]+?)\$\$)[ \t]*(?:\n|$)/
                );

                if (match) {
                    return {
                        type: "blockMath",
                        raw: match[0],
                        text: (match[1] ?? match[2]).trim()
                    };
                }
            },

            renderer(token) {
                return katex.renderToString(token.text, {
                    displayMode: true,
                    throwOnError: false,
                    trust: false
                });
            }
        },

        {
            name: "inlineMath",
            level: "inline",

            start(src) {
                return src.match(/\\{1,2}\(|\$/)?.index;
            },

            tokenizer(src) {
                const match = src.match(
                    /^(?:\\{1,2}\(([^\n]+?)\\{1,2}\)|\$(?![\s$])([^\n$]+?)(?<!\s)\$(?![\d$]))/
                );

                if (match) {
                    return {
                        type: "inlineMath",
                        raw: match[0],
                        text: (match[1] ?? match[2]).trim()
                    };
                }
            },

            renderer(token) {
                return katex.renderToString(token.text, {
                    displayMode: false,
                    throwOnError: false,
                    trust: false
                });
            }
        }
    ]
});

// Update preview based on the current mode
function updatePreview(content) {
    if (currentMode === "markdown") {
        preview.innerHTML = marked.parse(content);
    } else {
        preview.textContent =
            "LaTeX mode is active. Document rendering will be added soon.";
    }
}

// Save the current editor content
function saveContent() {
    localStorage.setItem(
        storageKeys[currentMode],
        editor.value
    );
}

// Load content for the current mode
function loadContent() {
    editor.value =
        localStorage.getItem(storageKeys[currentMode])
        ?? defaultContent[currentMode];

    updatePreview(editor.value);
}

// Update the active mode buttons
function updateModeButtons() {
    const isMarkdown = currentMode === "markdown";

    markdownModeBtn.classList.toggle("active", isMarkdown);
    latexModeBtn.classList.toggle("active", !isMarkdown);

    markdownModeBtn.setAttribute("aria-pressed", isMarkdown);
    latexModeBtn.setAttribute("aria-pressed", !isMarkdown);

    editor.placeholder = isMarkdown
        ? "Start typing Markdown..."
        : "Start typing LaTeX...";

    // Temporarily disable unsupported LaTeX features
    openFileBtn.disabled = !isMarkdown;
    pdfBtn.disabled = !isMarkdown;
}

// Switch between Markdown and LaTeX
function switchMode(newMode) {
    if (newMode === currentMode) return;

    saveContent();

    currentMode = newMode;

    localStorage.setItem("editorMode", currentMode);

    updateModeButtons();
    loadContent();
}

// Mode button events
markdownModeBtn.addEventListener("click", () => {
    switchMode("markdown");
});

latexModeBtn.addEventListener("click", () => {
    switchMode("latex");
});

// Initial setup
updateModeButtons();
loadContent();

// Live typing and autosave
editor.addEventListener("input", () => {
    updatePreview(editor.value);
    saveContent();
});

// PDF export
pdfBtn.addEventListener("click", () => {
    window.print();
});

// Dark mode toggle
toggleBtn.addEventListener("click", () => {

    document.body.classList.toggle("dark");

    const isDark = document.body.classList.contains("dark");

    localStorage.setItem("theme", isDark ? "dark" : "light");
});

// Open file button → trigger file input
openFileBtn.addEventListener("click", () => {
    fileInput.click();
});

// Read markdown file
fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

        const validExtensions = [".md",".markdown",".txt"];

        const isValid = validExtensions.some(ext =>
        file.name.toLowerCase().endsWith(ext)
        );

    if (!isValid) {
        alert("Please select a markdown file.");
        return;
    }

    const reader = new FileReader();

    reader.onload = (event) => {
    const content = event.target.result;

    localStorage.setItem("md", content);

    if (currentMode === "markdown") {
        editor.value = content;
        updatePreview(content);
    }
};

    reader.readAsText(file);
});

// Divider added
let isDragging = false;

divider.addEventListener("mousedown", () => {
    isDragging = true;
});

document.addEventListener("mouseup", () => {
    isDragging = false;
});

document.addEventListener("mousemove", (e) => {

    if (!isDragging) return;

    const containerWidth = document.querySelector(".container").offsetWidth;

    const leftWidth = (e.clientX / containerWidth) * 100;

    if (leftWidth < 20 || leftWidth > 80) return;

    editor.style.width = `${leftWidth}%`;

    preview.style.width = `${100 - leftWidth}%`;
});