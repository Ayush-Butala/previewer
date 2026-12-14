const editor = document.querySelector(".editor");
const preview = document.querySelector(".preview");
const pdfBtn = document.querySelector(".pdf-button");
const toggleBtn = document.querySelector(".dark-theme");
const fileInput = document.getElementById("fileInput");
const openFileBtn = document.getElementById("openFileBtn");
const savedTheme = localStorage.getItem("theme");
const divider = document.querySelector(".divider");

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

// Function to update preview (single source of truth)
function updatePreview(content) {
    preview.innerHTML = marked.parse(content);
}

// Load saved content OR default text
const saved = localStorage.getItem("md");

if (saved) {
    editor.value = saved;
} else {
    editor.value = `# Welcome
Start typing markdown here...`;
}

// Initial render
updatePreview(editor.value);

// Live typing → preview + save
editor.addEventListener("input", () => {
    const value = editor.value;
    updatePreview(value);
    localStorage.setItem("md", value);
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

        editor.value = content;
        updatePreview(content);
        localStorage.setItem("md", content);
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