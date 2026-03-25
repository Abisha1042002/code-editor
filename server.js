const express = require('express');
const cors = require('cors');
const { exec, spawn } = require('child_process');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
const os = require('os');

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Serve frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// ── Temp file helper ──────────────────────────────────────────
function writeTempFile(ext, code) {
  const dir = os.tmpdir();
  const name = `ce_${uuidv4().replace(/-/g, '')}${ext}`;
  const filePath = path.join(dir, name);
  fs.writeFileSync(filePath, code, 'utf8');
  return filePath;
}

function cleanUp(filePath) {
  try { fs.unlinkSync(filePath); } catch (_) {}
}

// ── Execute endpoint ──────────────────────────────────────────
app.post('/api/execute', (req, res) => {
  const { code, language } = req.body;
  if (!code || !language) return res.status(400).json({ error: 'Missing code or language' });

  const startTime = Date.now();
  const TIMEOUT = 10000; // 10s max

  const run = (cmd, filePath, cleanup) => {
    exec(cmd, { timeout: TIMEOUT, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      if (cleanup) cleanUp(filePath);
      const elapsed = Date.now() - startTime;
      res.json({
        stdout: stdout || '',
        stderr: err ? (stderr || err.message) : (stderr || ''),
        exitCode: err ? (err.code || 1) : 0,
        time: elapsed
      });
    });
  };

  switch (language) {
    case 'javascript': {
      const f = writeTempFile('.js', code);
      run(`node "${f}"`, f, true);
      break;
    }
    case 'python': {
      const f = writeTempFile('.py', code);
      run(`python3 "${f}"`, f, true);
      break;
    }
    case 'bash': {
      const f = writeTempFile('.sh', code);
      fs.chmodSync(f, '755');
      run(`bash "${f}"`, f, true);
      break;
    }
    case 'html': {
      // Return the HTML itself so the frontend can render it in an iframe
      res.json({ stdout: '', stderr: '', html: code, exitCode: 0, time: 0 });
      break;
    }
    case 'css': {
      res.json({ stdout: 'CSS preview rendered in browser.', stderr: '', exitCode: 0, time: 0 });
      break;
    }
    default:
      res.status(400).json({ error: `Language '${language}' not supported for execution.` });
  }
});

// ── Format endpoint (basic) ───────────────────────────────────
app.post('/api/format', (req, res) => {
  const { code, language } = req.body;
  if (!code) return res.json({ formatted: code });

  if (language === 'javascript' || language === 'html' || language === 'css') {
    // Basic JS formatter using node
    const f = writeTempFile('.js', `
const code = ${JSON.stringify(code)};
// Simple indent normalizer
const lines = code.split('\\n');
let indent = 0;
const out = lines.map(line => {
  const trimmed = line.trim();
  if (!trimmed) return '';
  if (trimmed.match(/^[}\\])]/) ) indent = Math.max(0, indent - 1);
  const result = '  '.repeat(indent) + trimmed;
  if (trimmed.match(/[{\\[(]$/) ) indent++;
  return result;
});
console.log(out.join('\\n'));
`);
    exec(`node "${f}"`, { timeout: 5000 }, (err, stdout) => {
      cleanUp(f);
      res.json({ formatted: err ? code : stdout.trimEnd() });
    });
  } else {
    res.json({ formatted: code });
  }
});

// ── Lint endpoint ─────────────────────────────────────────────
app.post('/api/lint', (req, res) => {
  const { code, language } = req.body;
  const errors = [];

  if (language === 'javascript') {
    // Basic syntax check via node --check
    const f = writeTempFile('.js', code);
    exec(`node --check "${f}"`, { timeout: 5000 }, (err, stdout, stderr) => {
      cleanUp(f);
      if (err && stderr) {
        const match = stderr.match(/(\d+)/);
        errors.push({ line: match ? parseInt(match[1]) : 1, message: stderr.trim() });
      }
      res.json({ errors });
    });
  } else if (language === 'python') {
    const f = writeTempFile('.py', code);
    exec(`python3 -m py_compile "${f}" 2>&1`, { timeout: 5000 }, (err, stdout, stderr) => {
      cleanUp(f);
      const combined = stdout + stderr;
      if (err && combined) {
        const match = combined.match(/line (\d+)/);
        errors.push({ line: match ? parseInt(match[1]) : 1, message: combined.trim() });
      }
      res.json({ errors });
    });
  } else {
    res.json({ errors });
  }
});

// ── File system API ───────────────────────────────────────────
const filesDB = {}; // In-memory file store

app.get('/api/files', (req, res) => res.json(Object.keys(filesDB).map(id => ({ id, ...filesDB[id] }))));

app.post('/api/files', (req, res) => {
  const { name, content, language } = req.body;
  const id = uuidv4();
  filesDB[id] = { name, content: content || '', language: language || 'javascript', createdAt: Date.now() };
  res.json({ id, ...filesDB[id] });
});

app.put('/api/files/:id', (req, res) => {
  const { id } = req.params;
  if (!filesDB[id]) return res.status(404).json({ error: 'File not found' });
  filesDB[id] = { ...filesDB[id], ...req.body, updatedAt: Date.now() };
  res.json({ id, ...filesDB[id] });
});

app.delete('/api/files/:id', (req, res) => {
  delete filesDB[req.params.id];
  res.json({ ok: true });
});

// ── Health ────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  exec('node --version && python3 --version', (err, stdout) => {
    res.json({ status: 'ok', runtimes: stdout.trim().split('\n'), uptime: process.uptime() });
  });
});

const PORT = 3456;
app.listen(PORT, () => console.log(`CodeEditor backend running on http://localhost:${PORT}`));
