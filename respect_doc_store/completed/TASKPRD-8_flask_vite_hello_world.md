# TASKPRD-8: Test App (Flask + Vite) Tasks
Status: COMPLETED

Parent: PRD-1: Test App (Flask + Vite) Hello World PRD

## Workspace Scope
- Root: `/Users/kevinsullivan/code/ReSpecT-MCP/test_app_root`
- In-scope: Minimal backend and frontend scaffolding for Hello World UI and `/api/health` endpoint; Vite dev proxy; dev servers.
- Out-of-scope: Persistence, multi-route navigation, auth, tests beyond manual verification, production hardening, deployment automation.

## Pre-Development Project Tree
Current tree (before implementation):

```
./test_app_root
```

## Relevant Files
- None yet (greenfield). All files below are proposed.

### Proposed New Files
- `test_app_root/backend/app.py` — Minimal Flask app exposing `GET /api/health`.
- `test_app_root/backend/requirements.txt` — Python deps (e.g., `flask`).
- `test_app_root/frontend/package.json` — Frontend package manifest (Vite + React).
- `test_app_root/frontend/vite.config.js` — Vite config with dev proxy to backend.
- `test_app_root/frontend/src/main.jsx` — React entry point.
- `test_app_root/frontend/src/App.jsx` — Renders Hello World and backend status.
- `test_app_root/setup.sh` — Idempotent setup script orchestrating backend/frontend install and dev servers.

### Existing Files Modified
- None (new project).

## Implementation Tasks

### TASK-9: Scaffold project structure
*Status*: COMPLETED  
[x] 9.1 Create backend/ and frontend/ under test_app_root  
[x] 9.2 Add backend/requirements.txt with `flask`  
[x] 9.3 Add a root .gitignore for venv/node_modules/build artifacts  
*Implements*: REQ-5, REQ-7  
Description: Create the base directory layout `backend/` and `frontend/` under the project root and initialize minimal configs/placeholders to enable incremental implementation.  
Acceptance Criteria:  
- `test_app_root/backend/` and `test_app_root/frontend/` directories exist.  
- A placeholder `requirements.txt` exists under `backend/` with `flask` listed.  
- A `.gitignore` at repo root ignores virtual envs, node_modules, and build artifacts.
### TASK-10: Implement Flask backend health endpoint
*Status*: COMPLETED  
[x] 10.1 Add Flask app at `backend/app.py` with `/api/health`  
[x] 10.2 Ensure dev run at http://localhost:5000  
[x] 10.3 Confirm `requirements.txt` includes Flask  
*Implements*: REQ-4, REQ-5  
Description: Create a minimal Flask app exposing `GET /api/health -> {"status":"ok"}` and runnable on `http://localhost:5000` during development.  
Acceptance Criteria:  
- `backend/app.py` defines a Flask app with route `GET /api/health` returning 200 and JSON `{ "status": "ok" }`.  
- Running `flask run` (or `python -m flask --app app run`) serves on `http://localhost:5000`.  
- Manual curl to `http://localhost:5000/api/health` returns the expected JSON.
### TASK-11: Scaffold React + Vite frontend and Hello World
*Status*: COMPLETED  
[x] 11.1 Add `frontend/package.json` with Vite + React  
[x] 11.2 Add `frontend/index.html` mounting `#root`  
[x] 11.3 Add `frontend/src/main.jsx` + `src/App.jsx`  
[x] 11.4 Add minimal `vite.config.js`  
*Implements*: REQ-3, REQ-5  
Description: Initialize a Vite React app in `frontend/` and render the text "Hello, World!" at the root page.  
Acceptance Criteria:  
- `frontend/` contains a Vite React project (JavaScript) with `npm run dev` serving on `http://localhost:5173`.  
- The DOM at `/` contains the exact substring "Hello, World!".
### TASK-12: Configure Vite dev proxy and surface backend status
*Status*: COMPLETED  
[x] 12.1 Add Vite dev proxy for `/api` -> `http://localhost:5000`  
[x] 12.2 Fetch `/api/health` in App and display status  
*Implements*: REQ-6, REQ-4  
Description: Configure `vite.config.js` to proxy `/api` to `http://localhost:5000` and add a small component to fetch `/api/health` on load, displaying the status value.  
Acceptance Criteria:  
- `vite.config.js` proxies `/api` to `http://localhost:5000` during dev without CORS errors.  
- Frontend `fetch('/api/health')` succeeds and displays `ok` on the page.
### TASK-13: Create idempotent setup.sh orchestrator
*Status*: COMPLETED  
[x] 13.1 Create `setup.sh` with uv checks  
[x] 13.2 Install backend deps via `uv`  
[x] 13.3 Install frontend deps via `npm install`  
[x] 13.4 Start Flask and Vite dev servers safely  
*Implements*: REQ-7, REQ-5  
Description: Add a root-level `setup.sh` that uses `uv` to create/reuse a Python venv and install backend deps, runs `npm install` in `frontend/`, and starts both dev servers. Script must be safe to re-run.  
Acceptance Criteria:  
- Running `./setup.sh` twice in succession completes without error, reusing envs/deps.  
- After completion, `GET http://localhost:5000/api/health` returns `{ "status": "ok" }` and `http://localhost:5173` renders "Hello, World!".  
- If `uv` is missing, the script prints clear installation instructions and exits gracefully.
### TASK-14: Developer usage notes and verification steps
*Status*: COMPLETED  
[x] 14.1 Add README with setup instructions  
[x] 14.2 Document expected URLs and checks  
*Implements*: REQ-5, REQ-7  
Description: Add a concise `README.md` section describing how to run `./setup.sh`, where the apps run, and manual verification steps.  
Acceptance Criteria:  
- README includes commands and expected URLs.  
- README documents manual checks for Hello World and `/api/health`.