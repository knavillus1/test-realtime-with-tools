# TASKPRD-13: Tasks for Flask + React/Vite Scaffold
Status: COMPLETED
Referenced by: TASKPRD-13

*Parent*: PRD-1: Flask + React/Vite Scaffold  

## Workspace Scope
- Root: `/Users/kevinsullivan/code/test-app`
- Modules: `backend/` (Flask), `frontend/` (React/Vite), `startup.sh` at repo root

## Pre-Development Project Tree
Project tree (before implementing tasks):
```
AGENTS.md
respect_doc_store
respect_doc_store/index.md
respect_doc_store/PRD-1_flask_react_vite_scaffold.md
respect_provisional
```

## Relevant Files
- Parent PRD: `respect_doc_store/PRD-1_flask_react_vite_scaffold.md`

### Proposed New Files
- `startup.sh` - Idempotent setup and run script (uv venv, deps, start both servers)
- `README.md` - Quickstart, prerequisites, troubleshooting
- `backend/pyproject.toml` - Python project manifest (Flask dependency) for uv
- `backend/app.py` - Minimal Flask app with `/api/health` and `/api/hello`
- `backend/.env.example` - Optional env variables (e.g., host/port)
- `frontend/package.json` - Vite/React dependencies and scripts
- `frontend/vite.config.ts` - Vite config with dev `server.proxy` for `/api`
- `frontend/index.html` - Vite entry HTML
- `frontend/src/main.tsx` - React entry
- `frontend/src/App.tsx` - App shell with routes
- `frontend/src/pages/HelloStatic.tsx` - Static hello page
- `frontend/src/pages/HelloApi.tsx` - Backend-powered hello page
- `frontend/src/styles/global.css` - Optional minimal styling

### Existing Files Modified
- `.gitignore` - Add `.venv`, `__pycache__/`, `dist/`, `node_modules/`

## Implementation Tasks

### TASK-14: Initialize repo structure and base config
*Status*: COMPLETED  
[x] 14.1 Create `backend/` and `frontend/` directories at repo root  
[x] 14.2 Add root `.gitignore` with `.venv/`, `__pycache__/`, `node_modules/`, `dist/`  
[x] 14.3 Verify project tree matches PRD Workspace Scope  
*Implements*: REQ-5  
*Description*: Create `backend/` and `frontend/` directories and add a root `.gitignore`. Ensure the repository layout matches the PRD Workspace Scope.  
*Acceptance Criteria*:
- `backend/` and `frontend/` exist at repo root  
- `.gitignore` includes `.venv/`, `__pycache__/`, `node_modules/`, `dist/`  
- Project tree matches expected layout  
*Reference*:
- `respect_doc_store/PRD-1_flask_react_vite_scaffold.md`
### TASK-15: Scaffold minimal Flask backend with uv
*Status*: COMPLETED  
[x] 15.1 Add `backend/pyproject.toml` with Flask dependency  
[x] 15.2 Implement `backend/app.py` exposing `GET /api/health` and `GET /api/hello`  
[x] 15.3 Add `backend/.env.example` with `HOST` and `PORT`  
[x] 15.4 Compile Python files to verify syntax (no deps)  
*Implements*: REQ-6  
*Description*: Add `backend/pyproject.toml` declaring Flask dependency and implement `backend/app.py` exposing `GET /api/health` and `GET /api/hello`. Bind to `127.0.0.1:5000` by default.  
*Acceptance Criteria*:
- `uv venv` creates `.venv/` at repo root  
- `uv pip install -e backend` (pyproject) installs Flask  
- Running backend locally serves `GET /api/health -> {"status":"ok"}` and `GET /api/hello -> {"message":"Hello from Flask"}` with HTTP 200  
- Backend logs startup and port clearly  
*Reference*:
- `respect_doc_store/PRD-1_flask_react_vite_scaffold.md`
### TASK-16: Scaffold Vite + React app with dev proxy
*Status*: COMPLETED  
[x] 16.1 Add `frontend/package.json` with React/Vite scripts  
[x] 16.2 Add `frontend/vite.config.ts` with proxy for `/api` -> `http://127.0.0.1:5000`  
[x] 16.3 Add TS config and base folders (`index.html`, `src/main.tsx`, `src/App.tsx`)  
[x] 16.4 Add minimal global styles  
*Implements*: REQ-7, REQ-10  
*Description*: Initialize a Vite React app (TypeScript preferred). Configure `vite.config.ts` to proxy `/api` to `http://127.0.0.1:5000` in development. Add base app shell and routes placeholder.  
*Acceptance Criteria*:
- `npm create vite@latest frontend -- --template react-ts` initialized  
- `vite.config.ts` includes `server.proxy = { '/api': 'http://127.0.0.1:5000' }`  
- `npm run dev` serves app at `http://localhost:5173`  
- App shell renders (no runtime errors)  
*Reference*:
- `respect_doc_store/PRD-1_flask_react_vite_scaffold.md`
### TASK-17: Implement Hello pages and routing
*Status*: COMPLETED  
[x] 17.1 Add React Router and define routes  
[x] 17.2 Add `HelloStatic` page rendering static text  
[x] 17.3 Add `HelloApi` page fetching from `/api/hello`  
[x] 17.4 Add basic navigation links and styles  
*Implements*: REQ-8, REQ-9  
*Description*: Add React pages `HelloStatic` and `HelloApi`. Configure client-side routing for `/hello-static` and `/hello-api`. `HelloApi` fetches from `/api/hello` with minimal loading/error states.  
*Acceptance Criteria*:
- Navigating to `/hello-static` displays static "Hello, World!"  
- Navigating to `/hello-api` displays backend message from `/api/hello`  
- Basic loading and error states visible during fetch  
- Light styling and navigation links between pages  
*Reference*:
- `respect_doc_store/PRD-1_flask_react_vite_scaffold.md`
### TASK-18: Create idempotent root startup.sh
*Status*: COMPLETED  
[x] 18.1 Add `startup.sh` with tool checks and idempotent setup  
[x] 18.2 Add process management and clean shutdown trap  
[x] 18.3 Print clear instructions and important URLs  
*Implements*: REQ-11  
*Description*: Implement `startup.sh` at repo root to provision and launch the dev environment. Script must be safe to re-run and provide clear output with URLs.  
*Acceptance Criteria*:
- Checks for `uv`; if missing, prints install hint and exits non-zero  
- Ensures `.venv/` exists (creates if missing) and activates it  
- Installs/updates backend deps via `uv` only when necessary  
- Installs frontend deps via `npm ci` if lockfile present, otherwise `npm install`  
- Starts Flask on `:5000` and Vite on `:5173` (e.g., via background processes or `concurrently`)  
- Re-running does not recreate venv unnecessarily nor duplicate installs  
- Prints clear start/stop instructions and important URLs  
*Reference*:
- `respect_doc_store/PRD-1_flask_react_vite_scaffold.md`
### TASK-19: Add README with quickstart and troubleshooting
*Status*: COMPLETED  
[x] 19.1 Write README prerequisites and repo layout  
[x] 19.2 Document Quickstart using `./startup.sh` and URLs  
[x] 19.3 Add troubleshooting for missing tools and port conflicts  
*Implements*: REQ-12  
*Description*: Write `README.md` with prerequisites (Python 3.11+, Node 18+, `uv`), first run steps, subsequent runs, URLs, and basic troubleshooting for port conflicts or missing tools.  
*Acceptance Criteria*:
- README shows `./startup.sh` as the primary entry  
- Documents expected backend and frontend URLs  
- Includes troubleshooting for missing `uv` and Node, and port-in-use conflicts  
- Includes brief description of repo layout  
*Reference*:
- `respect_doc_store/PRD-1_flask_react_vite_scaffold.md`