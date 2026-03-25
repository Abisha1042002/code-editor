/* ═══════════════════════════════════════════════
   CodeForge — editor.js
   Full client-side logic
═══════════════════════════════════════════════ */

const API = 'http://localhost:3456/api';

// ── State ──────────────────────────────────────
let files = [];
let activeFileId = null;
let tabSize = 2;
let fontSize = 13;
let wordWrap = false;
let autosave = true;
let autosaveTimer = null;
let lintErrors = [];
let isRunning = false;

// Default starter files
const STARTERS = [
  {
    name: 'index.js',
    language: 'javascript',
    content: `// Welcome to CodeForge!
// A full-stack code editor

function greet(name) {
  return \`Hello, \${name}! 🎉\`;
}

const message = greet('World');
console.log(message);

// Try some math
const nums = [1, 2, 3, 4, 5];
const sum = nums.reduce((a, b) => a + b, 0);
console.log('Sum:', sum);

// Async example
async function fetchData() {
  return new Promise(resolve => {
    setTimeout(() => resolve({ status: 'ok', data: [1,2,3] }), 100);
  });
}

fetchData().then(r => console.log('Fetched:', JSON.stringify(r)));
`
  },
  {
    name: 'hello.py',
    language: 'python',
    content: `# Python in CodeForge!

def greet(name):
    return f"Hello, {name}! 🐍"

message = greet("World")
print(message)

# List comprehension
squares = [x**2 for x in range(1, 6)]
print("Squares:", squares)

# Dictionary
person = {"name": "Alice", "age": 30, "lang": "Python"}
for key, val in person.items():
    print(f"  {key}: {val}")
`
  },
  {
    name: 'page.html',
    language: 'html',
    content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Preview</title>
  <style>
    body {
      font-family: system-ui, sans-serif;
      background: linear-gradient(135deg, #0f0f1a, #1a1a2e);
      color: #d8d6f0;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
    }
    .card {
      background: rgba(255,255,255,0.05);
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 16px;
      padding: 40px;
      text-align: center;
    }
    h1 { color: #00d4aa; margin-bottom: 12px; }
    p { opacity: 0.7; }
    button {
      margin-top: 20px;
      padding: 10px 24px;
      background: #00d4aa;
      color: #000;
      border: none;
      border-radius: 8px;
      font-weight: bold;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>CodeForge Preview</h1>
    <p>Edit this HTML and click Run to update the preview!</p>
    <button onclick="this.textContent='Clicked! ✓'">Click me</button>
  </div>
</body>
</html>`
  }
];

// ── Snippets ───────────────────────────────────
const SNIPPETS = {
  javascript: [
    { name: 'console.log', desc: 'Log to console', code: 'console.log($1);' },
    { name: 'async function', desc: 'Async function', code: 'async function $1() {\n  $2\n}' },
    { name: 'arrow function', desc: 'Arrow function', code: 'const $1 = ($2) => {\n  $3\n};' },
    { name: 'for...of loop', desc: 'Iterate array', code: 'for (const $1 of $2) {\n  $3\n}' },
    { name: 'fetch API', desc: 'Fetch request', code: 'const res = await fetch("$1");\nconst data = await res.json();\nconsole.log(data);' },
    { name: 'try/catch', desc: 'Error handling', code: 'try {\n  $1\n} catch (err) {\n  console.error(err);\n}' },
    { name: 'class', desc: 'ES6 Class', code: 'class $1 {\n  constructor($2) {\n    $3\n  }\n}' },
  ],
  python: [
    { name: 'print', desc: 'Print output', code: 'print($1)' },
    { name: 'def function', desc: 'Define function', code: 'def $1($2):\n    $3' },
    { name: 'class', desc: 'Class definition', code: 'class $1:\n    def __init__(self, $2):\n        $3' },
    { name: 'list comp', desc: 'List comprehension', code: '[$1 for $2 in $3]' },
    { name: 'with open', desc: 'File handling', code: 'with open("$1", "r") as f:\n    $2 = f.read()' },
    { name: 'try/except', desc: 'Exception handling', code: 'try:\n    $1\nexcept Exception as e:\n    print(f"Error: {e}")' },
  ],
  html: [
    { name: 'boilerplate', desc: 'HTML5 template', code: '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <title>$1</title>\n</head>\n<body>\n  $2\n</body>\n</html>' },
    { name: 'div.class', desc: 'Div with class', code: '<div class="$1">\n  $2\n</div>' },
    { name: 'link css', desc: 'Link stylesheet', code: '<link rel="stylesheet" href="$1">' },
    { name: 'script src', desc: 'Script tag', code: '<script src="$1"></script>' },
  ],
  css: [
    { name: 'flex center', desc: 'Flex centering', code: 'display: flex;\nalign-items: center;\njustify-content: center;' },
    { name: 'grid cols', desc: 'Grid layout', code: 'display: grid;\ngrid-template-columns: repeat($1, 1fr);\ngap: $2px;' },
    { name: 'media query', desc: 'Responsive breakpoint', code: '@media (max-width: $1px) {\n  $2\n}' },
    { name: ':root vars', desc: 'CSS variables', code: ':root {\n  --color: $1;\n  --font: $2;\n}' },
  ],
  bash: [
    { name: 'shebang', desc: 'Bash shebang', code: '#!/bin/bash\nset -e\n' },
    { name: 'for loop', desc: 'For loop', code: 'for i in $1; do\n  $2\ndone' },
    { name: 'if check', desc: 'If condition', code: 'if [ "$1" ]; then\n  $2\nfi' },
  ]
};

// ── Init ───────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  checkHealth();
  await loadFiles();
  if (files.length === 0) {
    for (const s of STARTERS) await createFile(s.name, s.language, s.content);
  }
  if (files.length > 0) activateFile(files[0].id);
  updateClock();
  setInterval(updateClock, 1000);
  renderSnippets();
  document.addEventListener('keydown', globalShortcuts);
});

// ── Health Check ───────────────────────────────
async function checkHealth() {
  try {
    const r = await fetch(`${API}/health`);
    const d = await r.json();
    const el = document.getElementById('runtime-badges');
    el.innerHTML = d.runtimes.map(v =>
      `<span class="runtime-badge ok">${v}</span>`
    ).join('');
    setStatus('Backend connected');
  } catch {
    document.getElementById('runtime-badges').innerHTML =
      '<span class="runtime-badge" style="color:var(--red)">No backend</span>';
    setStatus('Backend offline — execution disabled', 'warn');
    document.getElementById('status-conn').innerHTML =
      '<svg width="8" height="8" viewBox="0 0 8 8"><circle cx="4" cy="4" r="3" fill="var(--red)"/></svg> Offline';
  }
}

// ── File Management ────────────────────────────
async function loadFiles() {
  try {
    const r = await fetch(`${API}/files`);
    files = await r.json();
    renderFileTree();
    renderTabs();
  } catch { files = []; }
}

async function createFile(name, language, content) {
  try {
    const r = await fetch(`${API}/files`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, language, content: content || '' })
    });
    const f = await r.json();
    files.push(f);
    renderFileTree();
    renderTabs();
    return f;
  } catch {
    // Offline fallback
    const f = { id: Date.now().toString(), name, language, content: content || '' };
    files.push(f);
    renderFileTree();
    renderTabs();
    return f;
  }
}

async function saveFile(id, content) {
  const f = files.find(f => f.id === id);
  if (!f) return;
  f.content = content;
  f.modified = false;
  try {
    await fetch(`${API}/files/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content })
    });
  } catch { /* offline */ }
  renderFileTree();
  renderTabs();
}

async function deleteFile(id) {
  files = files.filter(f => f.id !== id);
  try { await fetch(`${API}/files/${id}`, { method: 'DELETE' }); } catch { }
  if (activeFileId === id) {
    activeFileId = files.length > 0 ? files[0].id : null;
  }
  renderFileTree();
  renderTabs();
  if (activeFileId) activateFile(activeFileId);
  else document.getElementById('editor').value = '';
}

function activateFile(id) {
  // Save current
  if (activeFileId) {
    const cur = files.find(f => f.id === activeFileId);
    if (cur) cur.content = document.getElementById('editor').value;
  }
  activeFileId = id;
  const f = files.find(f => f.id === id);
  if (!f) return;
  document.getElementById('editor').value = f.content || '';
  document.getElementById('lang-select').value = f.language || 'javascript';
  document.getElementById('status-lang').textContent = langLabel(f.language);
  updateGutter();
  updateFileInfo();
  lintErrors = [];
  renderLintOverlay();
  renderFileTree();
  renderTabs();
  renderSnippets();
}

function newFile() {
  const lang = document.getElementById('lang-select').value;
  const ext = { javascript: 'js', python: 'py', html: 'html', css: 'css', bash: 'sh' };
  const name = `file${files.length + 1}.${ext[lang] || 'txt'}`;
  createFile(name, lang, '').then(f => activateFile(f.id));
}

// ── Render ─────────────────────────────────────
function renderFileTree() {
  const tree = document.getElementById('file-tree');
  tree.innerHTML = files.map(f => `
    <div class="file-node ${f.id === activeFileId ? 'active' : ''} ${f.modified ? 'modified' : ''}"
         onclick="activateFile('${f.id}')">
      <div class="dot"></div>
      <span class="node-name">${escHtml(f.name)}</span>
      <span class="node-lang">${f.language || ''}</span>
      <span class="del-btn" onclick="event.stopPropagation(); deleteFile('${f.id}')">✕</span>
    </div>
  `).join('');
}

function renderTabs() {
  const bar = document.getElementById('tab-bar');
  bar.innerHTML = files.map(f => `
    <button class="tab ${f.id === activeFileId ? 'active' : ''}"
            onclick="activateFile('${f.id}')">
      <span>${langIcon(f.language)}</span>
      <span>${escHtml(f.name)}${f.modified ? ' ●' : ''}</span>
      <span class="tab-close" onclick="event.stopPropagation(); deleteFile('${f.id}')">✕</span>
    </button>
  `).join('');
}

function renderSnippets() {
  const lang = document.getElementById('lang-select').value;
  const list = SNIPPETS[lang] || [];
  document.getElementById('snippet-list').innerHTML = list.map(s => `
    <div class="snippet-item" onclick="insertSnippet(${JSON.stringify(s.code)})">
      <div class="s-name">${escHtml(s.name)}</div>
      <div class="s-desc">${escHtml(s.desc)}</div>
    </div>
  `).join('');
}

function insertSnippet(code) {
  const ed = document.getElementById('editor');
  const start = ed.selectionStart;
  const simple = code.replace(/\$\d/g, '');
  ed.value = ed.value.substring(0, start) + simple + ed.value.substring(ed.selectionEnd);
  ed.selectionStart = ed.selectionEnd = start + simple.length;
  ed.focus();
  onInput();
}

// ── Gutter ─────────────────────────────────────
function updateGutter() {
  const ed = document.getElementById('editor');
  const lines = (ed.value || '').split('\n').length;
  const fSize = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--font-size')) || 13;
  const lineH = fSize * 1.6;
  document.getElementById('gutter').style.fontSize = `${fSize}px`;
  document.getElementById('gutter').innerHTML = Array.from({ length: lines }, (_, i) =>
    `<div style="height:${lineH}px;line-height:${lineH}px">${i + 1}</div>`
  ).join('');
}

function syncScroll() {
  const scroll = document.querySelector('.editor-scroll');
  document.getElementById('gutter').scrollTop = scroll.scrollTop;
}

// ── Input handling ─────────────────────────────
function onInput() {
  const f = files.find(f => f.id === activeFileId);
  if (f) {
    f.content = document.getElementById('editor').value;
    f.modified = true;
  }
  updateGutter();
  updateFileInfo();
  renderTabs();
  if (autosave) {
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      if (activeFileId) saveFile(activeFileId, document.getElementById('editor').value);
    }, 1500);
  }
  searchInFile(document.getElementById('search-input')?.value || '');
}

function handleKeyDown(e) {
  // Tab
  if (e.key === 'Tab') {
    e.preventDefault();
    const ed = e.target;
    const start = ed.selectionStart;
    const end = ed.selectionEnd;
    const indent = ' '.repeat(tabSize);
    if (start === end) {
      ed.value = ed.value.substring(0, start) + indent + ed.value.substring(end);
      ed.selectionStart = ed.selectionEnd = start + tabSize;
    } else {
      // Multi-line indent
      const lines = ed.value.split('\n');
      let pos = 0, startLine = -1, endLine = -1;
      for (let i = 0; i < lines.length; i++) {
        if (pos + lines[i].length >= start && startLine === -1) startLine = i;
        if (pos + lines[i].length >= end) { endLine = i; break; }
        pos += lines[i].length + 1;
      }
      for (let i = startLine; i <= endLine; i++) {
        lines[i] = e.shiftKey ? lines[i].replace(new RegExp(`^ {1,${tabSize}}`), '') : indent + lines[i];
      }
      ed.value = lines.join('\n');
    }
    onInput();
    return;
  }

  // Auto-close brackets
  const pairs = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };
  if (pairs[e.key] && !e.ctrlKey && !e.metaKey) {
    const ed = e.target;
    const start = ed.selectionStart;
    const end = ed.selectionEnd;
    if (start !== end) {
      e.preventDefault();
      const selected = ed.value.substring(start, end);
      ed.value = ed.value.substring(0, start) + e.key + selected + pairs[e.key] + ed.value.substring(end);
      ed.selectionStart = start + 1;
      ed.selectionEnd = end + 1;
      onInput();
      return;
    }
  }

  // Enter — auto-indent
  if (e.key === 'Enter') {
    const ed = e.target;
    const pos = ed.selectionStart;
    const lineStart = ed.value.lastIndexOf('\n', pos - 1) + 1;
    const line = ed.value.substring(lineStart, pos);
    const indent = line.match(/^(\s*)/)[1];
    const lastChar = line.trim().slice(-1);
    const extra = ['{', '(', '['].includes(lastChar) ? ' '.repeat(tabSize) : '';
    e.preventDefault();
    const ins = '\n' + indent + extra;
    ed.value = ed.value.substring(0, pos) + ins + ed.value.substring(ed.selectionEnd);
    ed.selectionStart = ed.selectionEnd = pos + ins.length;
    onInput();
  }
}

function onCursorMove() {
  const ed = document.getElementById('editor');
  const text = ed.value.substring(0, ed.selectionStart);
  const lines = text.split('\n');
  const ln = lines.length;
  const col = lines[lines.length - 1].length + 1;
  document.getElementById('cursor-info').textContent = `Ln ${ln}, Col ${col}`;
  const selLen = Math.abs(ed.selectionEnd - ed.selectionStart);
  document.getElementById('sel-info').textContent = selLen > 0 ? `(${selLen} selected)` : '';
}

function updateFileInfo() {
  const val = document.getElementById('editor').value;
  const bytes = new Blob([val]).size;
  document.getElementById('file-size').textContent = bytes < 1024 ? `${bytes} bytes` : `${(bytes/1024).toFixed(1)}kb`;
}

// ── Run Code ───────────────────────────────────
async function runCode() {
  if (isRunning) return;
  isRunning = true;

  const code = document.getElementById('editor').value;
  const lang = document.getElementById('lang-select').value;

  // Switch to preview for HTML
  if (lang === 'html') {
    setOutTab('preview', document.querySelector('.out-tab:nth-child(2)'));
    document.getElementById('preview-frame').srcdoc = code;
    setStatus('HTML rendered in preview', 'ok');
    isRunning = false;
    return;
  }

  setOutTab('console', document.querySelector('.out-tab:nth-child(1)'));
  const runBtn = document.querySelector('.btn-run');
  runBtn.classList.add('running');
  runBtn.textContent = '⏸ Running...';
  setStatus('Running...');

  const startMs = Date.now();
  appendConsole('info', `▶ Running ${lang}...`, `${new Date().toLocaleTimeString()}`);

  try {
    const r = await fetch(`${API}/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language: lang })
    });
    const d = await r.json();
    const elapsed = Date.now() - startMs;

    if (d.stdout) appendConsole('stdout', d.stdout.trimEnd());
    if (d.stderr) appendConsole('stderr', d.stderr.trimEnd());
    if (!d.stdout && !d.stderr) appendConsole('info', '(no output)');

    const exitEl = document.createElement('div');
    exitEl.className = 'exec-meta';
    exitEl.innerHTML = `
      <span class="${d.exitCode === 0 ? 'ok' : 'err'}">Exit: ${d.exitCode}</span>
      <span>Time: ${d.time || elapsed}ms</span>
      <span>${new Date().toLocaleTimeString()}</span>
    `;
    document.getElementById('console-output').appendChild(exitEl);
    setStatus(d.exitCode === 0 ? 'Execution complete ✓' : 'Execution failed', d.exitCode === 0 ? 'ok' : 'err');
  } catch (err) {
    appendConsole('stderr', 'Backend not available. Start the server with:\n  cd backend && node server.js');
    setStatus('Backend offline', 'warn');
  }

  runBtn.classList.remove('running');
  runBtn.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 1.5L10.5 6L2 10.5V1.5Z" fill="currentColor"/></svg> Run';
  isRunning = false;

  const out = document.getElementById('console-output');
  out.scrollTop = out.scrollHeight;
}

function appendConsole(type, content, label) {
  const div = document.createElement('div');
  div.className = `console-entry ${type}`;
  div.innerHTML = `
    ${label ? `<div class="ce-label">${escHtml(label)}</div>` : ''}
    <div class="ce-content">${escHtml(content)}</div>
  `;
  document.getElementById('console-output').appendChild(div);
}

function clearOutput() {
  document.getElementById('console-output').innerHTML = '';
  document.getElementById('terminal-body').innerHTML = '';
  document.getElementById('preview-frame').srcdoc = '';
}

// ── Format ─────────────────────────────────────
async function formatCode() {
  const code = document.getElementById('editor').value;
  const lang = document.getElementById('lang-select').value;
  setStatus('Formatting...');
  try {
    const r = await fetch(`${API}/format`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language: lang })
    });
    const d = await r.json();
    document.getElementById('editor').value = d.formatted || code;
    onInput();
    setStatus('Formatted ✓', 'ok');
  } catch {
    setStatus('Format failed (backend offline)', 'warn');
  }
}

// ── Lint ───────────────────────────────────────
async function lintCode() {
  const code = document.getElementById('editor').value;
  const lang = document.getElementById('lang-select').value;
  setStatus('Linting...');
  try {
    const r = await fetch(`${API}/lint`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language: lang })
    });
    const d = await r.json();
    lintErrors = d.errors || [];
    renderLintOverlay();
    if (lintErrors.length === 0) {
      setStatus('No lint errors ✓', 'ok');
      appendConsole('info', '✓ No lint errors found');
    } else {
      lintErrors.forEach(e => appendConsole('stderr', `Line ${e.line}: ${e.message}`));
      setStatus(`${lintErrors.length} lint error(s)`, 'err');
    }
  } catch {
    setStatus('Lint failed (backend offline)', 'warn');
  }
}

function renderLintOverlay() {
  // Simple line highlighting
  const overlay = document.getElementById('lint-overlay');
  overlay.innerHTML = '';
}

// ── Search ─────────────────────────────────────
function searchInFile(query) {
  const res = document.getElementById('search-results');
  if (!query.trim()) { res.innerHTML = ''; return; }
  const code = document.getElementById('editor').value;
  const lines = code.split('\n');
  const matches = [];
  const re = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  lines.forEach((line, i) => {
    if (re.test(line)) {
      matches.push({ line: i + 1, content: line.trim().substring(0, 60) });
    }
    re.lastIndex = 0;
  });
  res.innerHTML = matches.slice(0, 20).map(m => `
    <div class="search-result" onclick="goToLine(${m.line})">
      <span class="line-num">${m.line}</span>
      ${escHtml(m.content).replace(new RegExp(escHtml(query), 'gi'), s => `<mark>${s}</mark>`)}
    </div>
  `).join('') || `<div class="search-result" style="color:var(--text3)">No results</div>`;
}

function goToLine(lineNum) {
  const ed = document.getElementById('editor');
  const lines = ed.value.split('\n');
  let pos = 0;
  for (let i = 0; i < lineNum - 1; i++) pos += lines[i].length + 1;
  ed.focus();
  ed.selectionStart = ed.selectionEnd = pos;
  ed.scrollTop = (lineNum - 3) * (parseInt(fontSize) * 1.6);
}

// ── Terminal ───────────────────────────────────
async function terminalEnter(e) {
  if (e.key !== 'Enter') return;
  const input = document.getElementById('terminal-input');
  const cmd = input.value.trim();
  if (!cmd) return;
  input.value = '';

  const body = document.getElementById('terminal-body');
  const cmdLine = document.createElement('div');
  cmdLine.className = 'terminal-line';
  cmdLine.innerHTML = `<span class="t-prompt">$</span> <span class="t-cmd">${escHtml(cmd)}</span>`;
  body.appendChild(cmdLine);

  try {
    const r = await fetch(`${API}/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: cmd, language: 'bash' })
    });
    const d = await r.json();
    if (d.stdout) {
      const out = document.createElement('div');
      out.className = 'terminal-line';
      out.innerHTML = `<span class="t-out">${escHtml(d.stdout.trimEnd())}</span>`;
      body.appendChild(out);
    }
    if (d.stderr) {
      const err = document.createElement('div');
      err.className = 'terminal-line err-line';
      err.innerHTML = `<span class="t-out">${escHtml(d.stderr.trimEnd())}</span>`;
      body.appendChild(err);
    }
  } catch {
    const err = document.createElement('div');
    err.className = 'terminal-line err-line';
    err.innerHTML = `<span class="t-out">Backend offline</span>`;
    body.appendChild(err);
  }
  body.scrollTop = body.scrollHeight;
}

// ── Panels ─────────────────────────────────────
function setPanelView(name) {
  document.querySelectorAll('.panel-view').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.act-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(`panel-${name}`).classList.add('active');
  document.querySelector(`[data-panel="${name}"]`)?.classList.add('active');
}

function setOutTab(name, btn) {
  document.querySelectorAll('.out-view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.out-tab').forEach(t => t.classList.remove('active'));
  document.getElementById(`out-${name}`).classList.add('active');
  if (btn) btn.classList.add('active');
}

function toggleOutputSize() {
  const panel = document.getElementById('output-panel');
  const isWide = panel.style.width === '600px';
  panel.style.width = isWide ? '380px' : '600px';
  document.getElementById('resize-out-btn').textContent = isWide ? '⬆' : '⬇';
}

// ── Settings ───────────────────────────────────
function openSettings() {
  document.getElementById('settings-modal').classList.add('open');
}

function closeSettings(e) {
  if (!e || e.target === document.getElementById('settings-modal')) {
    document.getElementById('settings-modal').classList.remove('open');
  }
}

function changeFontSize(val) {
  fontSize = parseInt(val);
  document.getElementById('font-size-val').textContent = `${val}px`;
  document.documentElement.style.setProperty('--font-size', `${val}px`);
  updateGutter();
}

function changeTabSize(val) {
  tabSize = parseInt(val);
  document.documentElement.style.setProperty('--tab-size', val);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
}

function toggleTheme() {
  const themes = ['dark', 'light', 'monokai', 'nord'];
  const cur = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = themes[(themes.indexOf(cur) + 1) % themes.length];
  applyTheme(next);
  document.getElementById('theme-select').value = next;
  setStatus(`Theme: ${next}`);
}

function toggleAutosave(val) {
  autosave = val;
  setStatus(`Auto-save ${val ? 'on' : 'off'}`);
}

function toggleWordWrap() {
  wordWrap = !wordWrap;
  document.getElementById('editor').style.whiteSpace = wordWrap ? 'pre-wrap' : 'pre';
  document.getElementById('wrap-btn').style.color = wordWrap ? 'var(--accent)' : '';
  setStatus(`Word wrap ${wordWrap ? 'on' : 'off'}`);
}

function changeLang(lang) {
  const f = files.find(f => f.id === activeFileId);
  if (f) f.language = lang;
  document.getElementById('status-lang').textContent = langLabel(lang);
  renderSnippets();
}

function clearEditor() {
  document.getElementById('editor').value = '';
  onInput();
}

function copyCode() {
  const val = document.getElementById('editor').value;
  navigator.clipboard?.writeText(val).then(() => setStatus('Copied to clipboard ✓'));
}

// ── Global shortcuts ───────────────────────────
function globalShortcuts(e) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runCode(); }
  if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); if (activeFileId) saveFile(activeFileId, document.getElementById('editor').value); }
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'F') { e.preventDefault(); formatCode(); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'n') { e.preventDefault(); newFile(); }
  if (e.key === 'Escape') closeSettings();
}

// ── Status bar ─────────────────────────────────
let statusTimer;
function setStatus(msg, type) {
  document.getElementById('status-msg').textContent = msg;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => {
    document.getElementById('status-msg').textContent = 'Ready';
  }, 3000);
}

function updateClock() {
  document.getElementById('status-time').textContent = new Date().toLocaleTimeString();
}

// ── Helpers ────────────────────────────────────
function escHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function langLabel(lang) {
  return { javascript: 'JavaScript', python: 'Python', html: 'HTML', css: 'CSS', bash: 'Bash' }[lang] || lang;
}

function langIcon(lang) {
  return { javascript: 'JS', python: 'PY', html: 'HT', css: 'CS', bash: 'SH' }[lang] || '??';
}
