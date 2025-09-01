# TASKPRD-10: Bootstrap Monorepo, Hello World, and One-Click Startup
Referenced by: TASKPRD-10

*Parent*: PRD-1: Greenfield Monorepo (Flask API + React/Vite UI)  

## Workspace Scope
Repository root. Create `backend/`, `frontend/`, and `startup.sh` at the root. No production deployment or databases; development-only hello world.

## Pre-Development Project Tree
.
├─ .git/
├─ .respect_doc_store/
├─ .respect_provisional/
└─ AGENTS.md

## Relevant Files
[No existing app files yet; this is a greenfield scaffold.]

### Proposed New Files
- `backend/pyproject.toml` - Python project managed by `uv`.
- `backend/app.py` - Flask app with `GET /api/hello` and CORS.
- `backend/README.md` - Backend run and API notes.
- `frontend/package.json` - Vite + React project manifest.
- `frontend/vite.config.ts` - Dev server config.
- `frontend/index.html` - App HTML shell.
- `frontend/src/main.tsx` - React root.
- `frontend/src/App.tsx` - Fetch from backend and render message.
- `startup.sh` - Idempotent bootstrap and concurrent run script with `uv`.
- `README.md` - One-click run guide, ports, troubleshooting.
- `.gitignore` - Ignore `.venv/`, `node_modules/`, build artifacts.

### Existing Files Modified
- None.

## Implementation Tasks

### TASK-11: Scaffold monorepo structure and docs
*Implements*: REQ-3  
*Description*: Create `backend/`, `frontend/`, `.gitignore`, and top-level `README.md` describing the project layout and run instructions.  
*Acceptance Criteria*:
- `ls` at repo root shows `backend/`, `frontend/`, `startup.sh` placeholder (or created in TASK-14).  
- `.gitignore` excludes `backend/.venv/`, `frontend/node_modules/`, and standard build outputs.  
- `README.md` explains purpose, ports (8000, 5173), and how to run.  

### TASK-12: Implement Flask backend with hello endpoint and CORS
*Implements*: REQ-4, REQ-6  
*Description*: Initialize Python project with `uv` and Flask. Add `backend/app.py` exposing `GET /api/hello` returning `{ "message": "Hello from backend" }` and enable CORS for `http://localhost:5173` in dev. Bind to `0.0.0.0:8000` (or available).  
*Acceptance Criteria*:
- `uv run python backend/app.py` (or equivalent) starts server on port 8000.  
- `curl http://localhost:8000/api/hello` returns HTTP 200 with expected JSON.  
- Requests from `http://localhost:5173` succeed without CORS errors.  

### TASK-13: Create React + Vite frontend and render backend message
*Implements*: REQ-5  
*Description*: Scaffold a React app with Vite under `frontend/`. Fetch `http://localhost:8000/api/hello` on load and render the `message` string. Provide a simple, styled page indicating backend connectivity.  
*Acceptance Criteria*:
- `npm run dev` in `frontend/` serves app on `http://localhost:5173/`.  
- Visiting the page displays the message from the backend.  
- Frontend build passes type-check (if TS) and lints (if configured).  

### TASK-14: Implement idempotent startup.sh using uv and npm
*Implements*: REQ-7, REQ-9  
*Description*: Add a top-level `startup.sh` that (1) checks/installs `uv` if missing, (2) creates/updates `backend/.venv` and installs Python deps via `uv`, (3) installs frontend deps via `npm ci` or `npm install`, and (4) runs backend and frontend concurrently with trap-based clean shutdown. Print service URLs on start. Re-running should be safe and fast.  
*Acceptance Criteria*:
- First run sets up environments and starts both services.  
- Subsequent runs are idempotent (no duplicate installs; works without manual cleanup).  
- Ctrl-C stops both processes; no orphaned processes remain.  
- Console prints URLs for API and UI.  

### TASK-15: Handle Node.js 20+ detection and optional nvm usage
*Implements*: REQ-8  
*Description*: Extend `startup.sh` to detect Node.js ≥20. If not available and `nvm` is installed, auto-install/use Node 20 LTS. Otherwise, print clear instructions and exit gracefully.  
*Acceptance Criteria*:
- Systems with Node 20+ proceed without interruption.  
- Systems with `nvm` but no Node 20 automatically install/use an appropriate version.  
- Systems without Node and without `nvm` receive actionable guidance.  

### TASK-16: Developer experience polish and troubleshooting
*Implements*: REQ-6, REQ-7, REQ-9  
*Description*: Add clear logging, port notes, and troubleshooting to `README.md`. Confirm CORS and fetch work reliably. If the default port 8000 is occupied, ensure the backend errors clearly or selects an available port and logs it.  
*Acceptance Criteria*:
- README contains troubleshooting for port conflicts and CORS.  
- Backend emits clear startup logs including the active port.  
- Manual smoke test: running `./startup.sh` shows the frontend with the backend message and stops cleanly with Ctrl-C.

<!-- ReSpecT v0.1.0 -->