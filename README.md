# CodeForge — Full Stack Code Editor

A professional, self-hosted code editor with real backend execution.

## Features

### Frontend
- Multi-file tabbed workspace (HTML/CSS/JS/Python/Bash)
- Monaco-style editor with line numbers, auto-indent, bracket matching
- File explorer sidebar with create/delete
- Code snippets library (per language)
- In-file search with line jumping
- Built-in terminal
- Live HTML preview (iframe)
- 4 themes: Dark, Light, Monokai, Nord
- Font size & tab size settings
- Word wrap toggle
- Keyboard shortcuts

### Backend (Node.js/Express)
- Real code execution: JavaScript (Node.js) & Python 3
- Bash terminal execution
- In-memory file storage (REST API)
- Auto-save support
- Basic code formatting
- Syntax/lint checking
- Health check with runtime detection

## Setup & Run

### Requirements
- Node.js 16+
- Python 3

### Install & Start

```bash
cd backend
npm install
node server.js
```

Then open your browser to: **http://localhost:3456**

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Enter` | Run code |
| `Ctrl+S` | Save file |
| `Ctrl+Shift+F` | Format code |
| `Ctrl+N` | New file |
| `Tab` | Indent (or indent selection) |
| `Shift+Tab` | Unindent selection |
| `Escape` | Close modal |

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/execute` | Execute code |
| POST | `/api/format` | Format code |
| POST | `/api/lint` | Lint code |
| GET | `/api/files` | List files |
| POST | `/api/files` | Create file |
| PUT | `/api/files/:id` | Update file |
| DELETE | `/api/files/:id` | Delete file |
| GET | `/api/health` | Check runtimes |

## Project Structure

```
codeeditor/
├── backend/
│   ├── server.js       # Express server + execution engine
│   └── package.json
└── frontend/
    ├── index.html      # Editor UI
    ├── style.css       # All styles + themes
    └── editor.js       # Full editor logic
```
