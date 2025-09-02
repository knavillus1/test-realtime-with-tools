# TASKPRD-13: Greenfield Monorepo Tasks
Status: COMPLETED

*Parent*: PRD-1: Greenfield Monorepo: Flask + React (Vite) with unified startup  

## Workspace Scope
PROJECT_ROOT: /Users/kevinsullivan/code/test-app  
Scope includes creating `backend/`, `frontend/`, and `scripts/` directories at the repository root.

## Pre-Development Project Tree
Current concise tree (omitting dot-directories and verbose env/node_modules):

```
AGENTS.md
respect_doc_store/
  index.md
  PRD-1_greenfield_flask_react_vite_monorepo.md
respect_provisional/
```

## Relevant Files
- respect_doc_store/PRD-1_greenfield_flask_react_vite_monorepo.md — Parent PRD
- AGENTS.md — Repo agent guidance

### Proposed New Files
- backend/requirements.txt — Python dependencies (Flask)
- backend/app.py — Minimal Flask app with /api/hello endpoint
- frontend/package.json — Vite React app manifest
- frontend/vite.config.js — Vite dev server config with API proxy
- frontend/index.html — Vite HTML entry
- frontend/src/main.jsx — React entry
- frontend/src/App.jsx — Fetches and displays Hello World
- scripts/startup.sh — One-command setup and concurrent run script
- .gitignore — Ignore virtualenv, node_modules, and build artifacts

### Existing Files Modified
- None initially

## Implementation Tasks

### TASK-14: Create monorepo skeleton
*Status*: COMPLETED  
[x] 14.1 Create backend/, frontend/, and scripts/ directories at repo root   
[x] 14.2 Add .gitignore entries (backend/.venv/, frontend/node_modules/, dist/, build/, .DS_Store, .env, __pycache__/, .pytest_cache/, .cache/)   
[x] 14.3 Verify directories exist and .gitignore contains required entries   
*Implements*: REQ-6  
*Description*: Create `backend/`, `frontend/`, and `scripts/` directories at the repository root and add an initial `.gitignore`.  
*Acceptance Criteria*:
- Directories exist in the root: `backend/`, `frontend/`, `scripts/`  
- `.gitignore` includes `backend/.venv/`, `frontend/node_modules/`, and common artifacts  
- Running `ls` shows the new structure
### TASK-15: Scaffold Flask backend with Hello World
*Status*: COMPLETED  
[x] 15.1 Add backend/requirements.txt with Flask>=2.3   
[x] 15.2 Create backend/app.py with /api/hello and env-based port (default 5001)   
[x] 15.3 Validate file layout and basic app startup code present   
*Implements*: REQ-7, REQ-10  
*Description*: Add minimal Flask app exposing `GET /api/hello` returning `{ "message": "Hello, World!" }`. Provide `requirements.txt` and environment-based port configuration (default 5001).  
*Acceptance Criteria*:
- `backend/requirements.txt` contains `Flask>=2.3`  
- `backend/app.py` starts a Flask app reading `APP_BACKEND_PORT` with default 5001  
- `curl http://localhost:5001/api/hello` returns `{"message":"Hello, World!"}` with HTTP 200 when run manually
### TASK-16: Scaffold Vite React frontend
*Status*: COMPLETED  
[x] 16.1 Add frontend/package.json for Vite + React (JS) with dev/build scripts   
[x] 16.2 Add frontend/index.html with #root mount point   
[x] 16.3 Add frontend/src/main.jsx and src/App.jsx that fetch /api/hello and render message   
[x] 16.4 Validate structure and basic app wiring present   
*Implements*: REQ-11  
*Description*: Initialize a Vite React app (JavaScript) that fetches `/api/hello` on load and renders the message.  
*Acceptance Criteria*:
- `frontend/` contains a Vite React app (JS)  
- `frontend/src/App.jsx` fetches `/api/hello` and displays the `message`  
- Visiting `http://localhost:5173` shows `Hello, World!` when both servers are running
### TASK-17: Configure Vite dev proxy to Flask
*Status*: COMPLETED  
[x] 17.1 Add frontend/vite.config.js with React plugin and server.proxy for /api   
[x] 17.2 Read APP_FRONTEND_PORT and APP_BACKEND_PORT env vars with sensible defaults   
[x] 17.3 Validate configuration file exists and maps /api to backend   
*Implements*: REQ-9, REQ-10  
*Description*: Configure `vite.config.js` to proxy `/api` requests to `http://localhost:5001`, and allow override via env variable if needed.  
*Acceptance Criteria*:
- `frontend/vite.config.js` includes `server.proxy` for `/api`  
- Browser requests to `/api/hello` succeed via Vite dev server without CORS errors
### TASK-18: Implement unified startup script
*Status*: COMPLETED  
[x] 18.1 Add scripts/startup.sh with preflight checks for python3, pip, node, npm   
[x] 18.2 Create/activate backend/.venv and install backend/requirements.txt idempotently   
[x] 18.3 Install frontend node deps idempotently (npm ci if lockfile, else npm install)   
[x] 18.4 Start Flask and Vite concurrently with APP_BACKEND_PORT/APP_FRONTEND_PORT   
[x] 18.5 Trap Ctrl+C to terminate both child processes and free ports; print URLs   
[x] 18.6 Basic smoke verification: processes launched and PIDs captured   
*Implements*: REQ-8, REQ-12, REQ-5, REQ-10  
*Description*: Create `scripts/startup.sh` to verify prerequisites, set up Python virtualenv in `backend/.venv`, install Python and Node dependencies idempotently, start Flask and Vite concurrently, print service URLs, and gracefully shut down on Ctrl+C.  
*Acceptance Criteria*:
- Running `scripts/startup.sh` starts both servers and prints URLs  
- Re-running the script skips redundant installs when no changes  
- Ctrl+C cleanly terminates both processes; ports are freed  
- Ports are overridable via `APP_BACKEND_PORT` and `APP_FRONTEND_PORT`
### TASK-19: Document usage and OS support
*Status*: COMPLETED  
[x] 19.1 Expand scripts/startup.sh header with OS support and env var docs   
[x] 19.2 Add README with quick start, prerequisites, verification steps, and WSL notes   
[x] 19.3 Validate documentation present and aligned with implementation   
*Implements*: REQ-4, REQ-12, REQ-10  
*Description*: Add usage notes and OS expectations (macOS/Linux; Windows via WSL) to script header and a brief README section. Include quick-start steps and verification commands.  
*Acceptance Criteria*:
- Script header documents OS support and environment variables  
- README contains quick start: prerequisites, run, expected URLs, and verification steps  
- Notes on WSL included