const editor = document.querySelector(".editor");
const preview = document.querySelector(".preview");
const pdfBtn = document.querySelector(".pdf-button");
const toggleBtn = document.querySelector(".dark-theme");
const fileInput = document.getElementById("fileInput");
const openFileBtn = document.getElementById("openFileBtn");
const downloadSourceBtn = document.getElementById("downloadSourceBtn");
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

// LaTeX library assets
const LATEX_BASE_URL =
    "https://cdn.jsdelivr.net/npm/latex.js@0.12.6/dist/";

// Track the latest LaTeX rendering request
let latexRenderId = 0;
let latexPrintSource = null;

// Parse rows and cells from a LaTeX table
function readTableRows(body, columnCount) {

    const rows = [];

    let row = [];
    let cell = "";
    let depth = 0;
    let inMath = false;

    function finishRow() {

        row.push(cell.trim());

        if (row.length > 1 || row[0]) {

            if (row.length !== columnCount) {
                throw new Error(
                    "Table row must have " +
                    columnCount +
                    " cells."
                );
            }

            rows.push(row);
        }

        row = [];
        cell = "";
    }

    for (let i = 0; i < body.length; i++) {

        const ch = body[i];
        const next = body[i + 1];

        if (ch === "\\") {

            // Recognize horizontal line commands
            if (
                depth === 0 &&
                !inMath &&
                body.startsWith("\\hline", i) &&
                !/[A-Za-z]/.test(body[i + 6] || "")
            ) {
                i += 5;
                continue;
            }

            // End of a table row
            if (
                next === "\\" &&
                depth === 0 &&
                !inMath
            ) {
                finishRow();
                i++;
                continue;
            }

            // Preserve other LaTeX commands
            cell += ch;

            if (next !== undefined) {
                cell += next;
                i++;
            }

            continue;
        }

        // Ignore LaTeX comments
        if (ch === "%") {
            while (
                i + 1 < body.length &&
                body[i + 1] !== "\n"
            ) {
                i++;
            }

            continue;
        }

        if (ch === "{") depth++;
        if (ch === "}") depth--;
        if (ch === "$") inMath = !inMath;

        // Separate table cells
        if (
            ch === "&" &&
            depth === 0 &&
            !inMath
        ) {
            row.push(cell.trim());
            cell = "";
        } else {
            cell += ch;
        }
    }

    if (depth !== 0 || inMath) {
        throw new Error(
            "Unclosed brace or math expression in table."
        );
    }

    finishRow();

    return rows;
}

// Extract tabular environments before LaTeX.js parsing
function prepareLatexTables(content) {

    const tables = [];

    const source = content.replace(

        /\\begin\s*\{tabular\}\s*\{([^{}]*)\}([\s\S]*?)\\end\s*\{tabular\}/g,

        (_, spec, body) => {

            const columns = spec.replace(/[|\s]/g, "");

            if (!/^[lcr]+$/.test(columns)) {
                throw new Error(
                    "Only l, c and r table columns are supported."
                );
            }

            let marker =
                "LATEXTABLEMARKER" +
                tables.length +
                "END";

            while (content.includes(marker)) {
                marker += "X";
            }

            tables.push({

                marker,

                columns,

                rows: readTableRows(
                    body,
                    columns.length
                )
            });

            return "\n\n" + marker + "\n\n";
        }
    );

    return { source, tables };
}

// Convert extracted LaTeX tables into HTML tables
function insertLatexTables(documentWrapper, tables) {

    const alignment = {
        l: "left",
        c: "center",
        r: "right"
    };

    for (const tableData of tables) {

        const table = document.createElement("table");

        table.className = "latex-table";

        const tbody = document.createElement("tbody");

        for (const rowData of tableData.rows) {

            const row = document.createElement("tr");

            rowData.forEach((value, index) => {

                const cell =
                    document.createElement("td");

                cell.style.textAlign =
                    alignment[tableData.columns[index]];

                if (value.trim()) {

                    const generator =
                        new latexjs.HtmlGenerator({
                            hyphenate: false
                        });

                    const result = latexjs.parse(value, {
                        generator: generator
                    });

                    const fragment = result.domFragment();

                    const body =
                        fragment.querySelector(".body")
                        || fragment;

                    const paragraph =
                        body.childElementCount === 1 &&
                        body.firstElementChild?.tagName === "P"
                            ? body.firstElementChild
                            : body;

                    cell.append(
                        ...Array.from(paragraph.childNodes)
                    );
                }

                row.appendChild(cell);
            });

            tbody.appendChild(row);
        }

        table.appendChild(tbody);

        // Find the placeholder in the rendered document
        const placeholder = Array.from(
            documentWrapper.querySelectorAll("p, div")
        ).reverse().find(element =>
            element.textContent.trim() === tableData.marker
        );

        if (!placeholder) {
            throw new Error(
                "Could not locate a generated table placeholder."
            );
        }

        placeholder.replaceWith(table);
    }
}

// Render a paginated LaTeX document
async function renderLatex(content) {

    const renderId = ++latexRenderId;

    pdfBtn.disabled = true;

    latexPrintSource = null;

    preview.replaceChildren();

    if (!content.trim()) {
        return;
    }

    const frame = document.createElement("iframe");

    frame.className = "latex-frame";
    frame.title = "LaTeX document preview";

    // Scripts are required for Paged.js.
    // Do not grant access to the parent website's origin.
    frame.setAttribute(
    "sandbox",
    "allow-scripts allow-modals"
    );

    try {

        if (typeof latexjs === "undefined") {
            throw new Error("LaTeX.js could not be loaded.");
        }

        // Extract unsupported table environments
        const prepared = prepareLatexTables(content);

        // Parse remaining LaTeX
        const generator = new latexjs.HtmlGenerator({
            hyphenate: false
        });

        const result = latexjs.parse(prepared.source, {
            generator: generator
        });

        // Detect two-column mode
        const documentClass = content.match(
            /\\documentclass\s*\[([^\]]*)\]/
        );

        const isTwoColumn = documentClass
            ? documentClass[1]
                .split(",")
                .some(option => option.trim() === "twocolumn")
            : false;

        // Convert the generated document into HTML
        const documentWrapper = document.createElement("div");

        documentWrapper.className = isTwoColumn
            ? "latex-document two-column"
            : "latex-document";

        documentWrapper.appendChild(result.domFragment());

        // Restore tables in the generated document
        insertLatexTables(
            documentWrapper,
            prepared.tables
        );

        // Collect LaTeX stylesheet references
        const assets = document.createElement("div");

        assets.appendChild(
            result.stylesAndScripts(LATEX_BASE_URL)
        );

        // Keep stylesheet links only
        const stylesheetLinks = Array.from(
            assets.querySelectorAll('link[rel="stylesheet"]')
        ).map(link => link.outerHTML).join("\n");

        const paginationCSS = `
    @page {
        size: A4;
        margin: 20mm;

        @bottom-center {
            content: counter(page);
            font-size: 10pt;
            color: #555;
        }
    }

    .latex-document {
        width: 100%;
        color: #000;
        font-size: 11pt;
        line-height: 1.4;
        box-sizing: border-box;
    }

    .latex-document .body {
        width: auto !important;
        max-width: none !important;
        margin: 0 !important;
        padding: 0 !important;
    }

    .latex-document.two-column {
        column-count: 2 !important;
        column-gap: 8mm !important;
        column-fill: balance;
    }

    /* Full-width document header */

.latex-document .title,
.latex-document .author,
.latex-document .date,
.latex-document .maketitle {
    column-span: all !important;
    text-align: center !important;
    text-align-last: center !important;
    text-indent: 0 !important;
    width: 100%;
}

/* Prevent justified text inside the header */

.latex-document .title *,
.latex-document .author *,
.latex-document .date *,
.latex-document .maketitle * {
    text-align: center !important;
    text-align-last: center !important;
    text-indent: 0 !important;
}

/* Title formatting */

.latex-document .title {
    font-size: 20pt;
    margin-bottom: 12px;
}

/* Author formatting */

.latex-document .author {
    font-size: 12pt;
    margin-bottom: 6px;
}

/* Date formatting */

.latex-document .date {
    font-size: 11pt;
    margin-bottom: 20px;
}

    .latex-document h1,
    .latex-document h2,
    .latex-document h3,
    .latex-document h4 {
        break-after: avoid;
    }

    .latex-document p {
        orphans: 3;
        widows: 3;
    }

    .latex-document .katex-display,
    .latex-document img,
    .latex-document figure {
        break-inside: avoid;
    }

    .latex-document img {
        max-width: 100%;
    }

    .latex-document .katex-display {
        font-size: 0.9em;
    }
    /* LaTeX table rendering */

.latex-document .latex-table {
    width: 100%;
    max-width: 100%;
    border-collapse: collapse;
    margin: 12px auto;
    font-size: 0.9em;
    break-inside: avoid-column;
}

.latex-document .latex-table td {
    border: 1px solid #b5b5b5;
    padding: 5px 7px;
    vertical-align: middle;
    overflow-wrap: anywhere;
    text-indent: 0;
}

.latex-document .latex-table td p {
    margin: 0;
    padding: 0;
    text-indent: 0;
}

.latex-document .latex-table tr {
    break-inside: avoid;
}

.latex-document .latex-table .katex {
    font-size: 1em;
}
`;

        // Create an isolated document for pagination
        frame.srcdoc = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">

    ${stylesheetLinks}

    <link rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.css">

    <style id="pagination-css">
        ${paginationCSS}
    </style>

    <style>
        html, body {
            margin: 0;
            padding: 0;
            background: #e5e7eb;
        }

        .pagedjs_pages {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
    width: max-content;
    min-width: 0;
    padding: 0;
    margin: 0 auto;
    box-sizing: border-box;
}

#paginated-output {
    padding: 16px;
    box-sizing: border-box;
}

.zoom-bar {
    position: sticky;
    top: 0;
    z-index: 1000;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 10px;
    padding: 10px;
    background: #ffffff;
    border-bottom: 1px solid #d0d7de;
    font-family: Arial, sans-serif;
}

.zoom-bar[hidden] {
    display: none;
}

.zoom-bar button {
    padding: 6px 12px;
    border: 1px solid #d0d7de;
    border-radius: 5px;
    background: #f6f8fa;
    color: #24292e;
    cursor: pointer;
}

.zoom-bar button:hover {
    background: #e5e7eb;
}

#zoom-level {
    min-width: 45px;
    text-align: center;
    font-size: 14px;
    color: #24292e;
}

        .pagedjs_page {
            background: white;
            box-shadow: 0 2px 8px rgba(0,0,0,0.15);
            margin: 0 !important;
            flex-shrink: 0;
        }
    </style>

    <script>
        window.PagedConfig = {
            auto: false
        };
    </script>

    <script src="https://cdn.jsdelivr.net/npm/pagedjs@0.4.3/dist/paged.polyfill.js">
    </script>

</head>
<body>

    <div id="latex-source">
        ${documentWrapper.outerHTML}
    </div>

    <div class="zoom-bar" id="zoom-bar" hidden>
    <button id="zoom-out" title="Zoom out">−</button>

    <span id="zoom-level">100%</span>

    <button id="zoom-in" title="Zoom in">+</button>

    <button id="fit-width">Fit width</button>
</div>

<div id="paginated-output"></div>

    <script>

        let currentZoom = 1;
let autoFit = true;

// Apply zoom to the rendered pages
function applyZoom(value) {
    const pages = document.querySelector(".pagedjs_pages");

    if (!pages) return;

    currentZoom = Math.max(0.1, Math.min(1.5, value));

    pages.style.zoom = String(currentZoom);

    document.getElementById("zoom-level").textContent =
        Math.round(currentZoom * 100) + "%";
}

// Fit the A4 page inside the available preview width
function fitPageWidth() {
    const page = document.querySelector(".pagedjs_page");

    if (!page) return;

    const availableWidth =
        document.documentElement.clientWidth - 32;

    const actualPageWidth = page.offsetWidth;

    if (!actualPageWidth) return;

    const scale = availableWidth / actualPageWidth;

    applyZoom(Math.min(scale, 1));
}

// Zoom out
document.getElementById("zoom-out")
    .addEventListener("click", () => {
        autoFit = false;
        applyZoom(currentZoom - 0.1);
    });

// Zoom in
document.getElementById("zoom-in")
    .addEventListener("click", () => {
        autoFit = false;
        applyZoom(currentZoom + 0.1);
    });

// Fit width button
document.getElementById("fit-width")
    .addEventListener("click", () => {
        autoFit = true;
        fitPageWidth();
    });

// Automatically adjust when the preview panel is resized
window.addEventListener("resize", () => {
    if (autoFit) {
        fitPageWidth();
    }
});    

// Fill each generated page sequentially
function fixColumnFlow() {

    const pages = document.querySelectorAll(".pagedjs_page");

    pages.forEach(page => {

        const pageContent = page.querySelector(
            ".pagedjs_page_content"
        );

        const documentContent = page.querySelector(
            ".latex-document.two-column"
        );

        if (!pageContent || !documentContent) return;

        const pageRect =
            pageContent.getBoundingClientRect();

        const documentRect =
            documentContent.getBoundingClientRect();

        const availableHeight = Math.floor(
            pageRect.bottom - documentRect.top
        ) - 2;

        if (availableHeight <= 0) return;

        // Preserve previous layout in case of overflow
        const previousStyle = documentContent.style.cssText;

        // Constrain columns to the available page height
        documentContent.style.height =
            availableHeight + "px";

        // Fill the left column before the right column
        documentContent.style.setProperty(
            "column-fill",
            "auto",
            "important"
        );

        // Restore the previous layout if reflow causes overflow
        if (
            documentContent.scrollWidth >
                documentContent.clientWidth + 2 ||

            documentContent.scrollHeight >
                documentContent.clientHeight + 2
        ) {
            documentContent.style.cssText = previousStyle;

            console.warn(
                "Sequential columns caused overflow; " +
                "restoring previous page layout."
            );
        }
    });
}

        async function paginateDocument() {

            const source = document.getElementById("latex-source");
            const output = document.getElementById("paginated-output");

            try {

                if (!window.Paged) {
                    throw new Error("Paged.js could not be loaded.");
                }

                await document.fonts.ready;

                const previewer = new Paged.Previewer();

                const css = document.getElementById(
                    "pagination-css"
                ).textContent;

                await previewer.preview(
                    source.innerHTML,
                    [
                        { "latex-pages.css": css }
                    ],
                    output
                );

               source.remove();
               // Correct the reading order of the two-column pages
                fixColumnFlow();

// Print-specific styling
const printStyle = document.createElement("style");

printStyle.textContent = [
    "@media print {",

    "    @page {",
    "        size: A4;",
    "        margin: 0;",
    "    }",

    "    html, body {",
    "        margin: 0 !important;",
    "        padding: 0 !important;",
    "        background: white !important;",
    "        overflow: visible !important;",
    "    }",

    "    .zoom-bar {",
    "        display: none !important;",
    "    }",

    "    #paginated-output {",
    "        margin: 0 !important;",
    "        padding: 0 !important;",
    "    }",

    "    .pagedjs_pages {",
    "        display: block !important;",
    "        zoom: 1 !important;",
    "        width: auto !important;",
    "        min-width: 0 !important;",
    "        padding: 0 !important;",
    "        margin: 0 !important;",
    "    }",

    "    .pagedjs_page {",
    "        margin: 0 !important;",
    "        box-shadow: none !important;",
    "        break-after: page;",
    "        break-inside: avoid;",
    "    }",

    "    .pagedjs_page:last-child {",
    "        break-after: auto;",
    "    }",

    "}"
].join("\\n");

document.head.appendChild(printStyle);

// Keep existing zoom functionality
document.getElementById("zoom-bar").hidden = false;

requestAnimationFrame(() => {
    fitPageWidth();
});

// Notify the main website that rendering is complete
window.parent.postMessage(
    { type: "latex-print-ready" },
    "*"
);

            } catch (error) {

                output.replaceChildren();

                const message = document.createElement("p");

                message.style.color = "red";

                console.error("Paged.js full error:", error);

                message.textContent =
                "Pagination error: " +
                (error?.message || String(error));

                output.appendChild(message);
            }
        }

        // Receive a PDF export request from the parent website
window.addEventListener("message", (event) => {

    if (event.source !== window.parent) return;

    if (event.data?.type !== "print-latex") return;

    const pages =
        document.querySelector(".pagedjs_pages");

    if (!pages) return;

    window.print();
});

        window.addEventListener("load", paginateDocument);
    </script>

</body>
</html>`;

        // Prevent outdated renders from replacing newer ones
        if (
            renderId !== latexRenderId ||
            currentMode !== "latex"
        ) {
            return;
        }

        latexPrintSource = content;
        preview.appendChild(frame);

    } catch (error) {

        if (renderId !== latexRenderId) {
            return;
        }

        const message = document.createElement("div");

        message.style.color = "#dc2626";
        message.style.padding = "15px";
        message.style.whiteSpace = "pre-wrap";

        message.textContent =
            "LaTeX Rendering Error\n\n" + error.message;

        preview.appendChild(message);

        console.error("LaTeX rendering error:", error);
    }
}

// Update preview based on the current mode
function updatePreview(content) {

    preview.classList.toggle(
        "latex-preview",
        currentMode === "latex"
    );

    if (currentMode === "markdown") {

        latexRenderId++;

        preview.innerHTML = marked.parse(content);

    } else {

        renderLatex(content);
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

    // File upload and download are supported in both modes
    openFileBtn.disabled = false;
    downloadSourceBtn.disabled = false;

    // LaTeX PDF export will be implemented next
    pdfBtn.disabled = !isMarkdown;
}

// Switch between Markdown and LaTeX
function switchMode(newMode) {
    if (newMode === currentMode) return;

    clearTimeout(renderTimeout);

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
let renderTimeout;

editor.addEventListener("input", () => {
    saveContent();

    clearTimeout(renderTimeout);

    if (currentMode === "markdown") {
        updatePreview(editor.value);
    } else {

        pdfBtn.disabled = true;

        renderTimeout = setTimeout(() => {
            updatePreview(editor.value);
        }, 1000);
    }
});

// Listen for completed LaTeX rendering
window.addEventListener("message", (event) => {

    const frame = preview.querySelector(".latex-frame");

    if (!frame) return;

    if (event.source !== frame.contentWindow) return;

    if (event.data?.type !== "latex-print-ready") return;

    if (
        currentMode === "latex" &&
        latexPrintSource === editor.value
    ) {
        frame.dataset.ready = "true";
        pdfBtn.disabled = false;
    }
});

// PDF export
pdfBtn.addEventListener("click", () => {

    // Existing Markdown PDF export
    if (currentMode === "markdown") {
        window.print();
        return;
    }

    // LaTeX PDF export
    const frame = preview.querySelector(".latex-frame");

    if (
        !frame ||
        frame.dataset.ready !== "true" ||
        latexPrintSource !== editor.value
    ) {
        alert("Please wait for LaTeX rendering to finish.");
        return;
    }

    frame.contentWindow.postMessage(
        { type: "print-latex" },
        "*"
    );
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

// Read Markdown or LaTeX file
fileInput.addEventListener("change", async (e) => {
    const file = e.target.files[0];

    if (!file) return;

    const fileName = file.name.toLowerCase();

    const validExtensions = [
        ".md",
        ".markdown",
        ".txt",
        ".tex"
    ];

    const isValid = validExtensions.some(extension =>
        fileName.endsWith(extension)
    );

    if (!isValid) {
        alert("Please select a Markdown or LaTeX file.");
        fileInput.value = "";
        return;
    }

    const targetMode = fileName.endsWith(".tex")
        ? "latex"
        : "markdown";

    try {
        const content = await file.text();

        const existingContent =
            localStorage.getItem(storageKeys[targetMode]);

        // Prevent accidental replacement of an existing draft
        if (
            existingContent &&
            existingContent.trim() &&
            existingContent !== content
        ) {
            const confirmed = confirm(
                "Opening this file will replace your saved " +
                targetMode +
                " draft. Continue?"
            );

            if (!confirmed) return;
        }

        // Automatically select the correct editor
        switchMode(targetMode);

        clearTimeout(renderTimeout);

        editor.value = content;

        saveContent();
        updatePreview(editor.value);

    } catch (error) {
        alert("Unable to open file: " + error.message);

        console.error("File reading error:", error);
    } finally {
        fileInput.value = "";
    }
});

// Download the current document
downloadSourceBtn.addEventListener("click", () => {

    const isMarkdown = currentMode === "markdown";

    const fileName = isMarkdown
        ? "document.md"
        : "document.tex";

    const blob = new Blob(
        [editor.value],
        { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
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