# TASKPRD-14: Scaffold Backend + Frontend + Startup Script
`Status`: COMPLETED
*Parent*: PRD-1: Greenfield Flask + React/Vite/TS Scaffold  

## Workspace Scope
- Root: `.` (repository root)
- Aimed modules: `backend/` (Flask), `frontend/` (Vite React TS), root `startup.sh`

## Pre-Development Project Tree
- `AGENTS.md`
- `.gitignore`
- `respect_doc_store/guidance/init-guidance.md`

## Relevant Files
- Reference: `respect_doc_store/guidance/init-guidance.md` (project initialization guidance)

### Proposed New Files
- `backend/app.py` - Flask app entrypoint with health and hello routes
- `backend/requirements.txt` - Python deps (`Flask`, `flask-cors` if chosen)
- `frontend/package.json` - Vite React TS project manifest
- `frontend/vite.config.ts` - Dev proxy config to backend
- `frontend/tsconfig.json` - TypeScript configuration
- `frontend/index.html` - Vite entry HTML
- `frontend/src/main.tsx` - React app bootstrap
- `frontend/src/App.tsx` - Root component with link to `/hello`
- `frontend/src/routes/Hello.tsx` - Hello route fetching `/api/hello`
- `startup.sh` - Idempotent setup and concurrent dev server orchestration

### Existing Files Modified
- `README.md` (if present) or create minimal quickstart section

## Implementation Tasks

### TASK-15: Scaffold backend with Flask and health endpoint
`Status`: COMPLETED
[x] 15.1 Create backend directory `backend/` and `backend/app.py` skeleton   
[x] 15.2 Add `backend/requirements.txt` with Flask and optional CORS deps   
[x] 15.3 Implement `/api/health` endpoint returning `{ "status": "ok" }`   
[x] 15.4 Support env `BACKEND_PORT` (default 5001) and add run guard   
*Implements*: REQ-8, REQ-9, REQ-6  
*Description*: Create `backend/` with Flask app, environment-driven port (default 5001), and `/api/health` returning `{ "status": "ok" }`.  
*Acceptance Criteria*:
- `uv` installs deps and `.venv/` created  
- `flask run` (or python `app.py`) serves on `localhost:5001`  
- `GET /api/health` returns HTTP 200 and `{ "status": "ok" }`  
- Port configurable via env var (e.g., `BACKEND_PORT`)
### TASK-16: Implement hello-world backend route
`Status`: COMPLETED
[x] 16.1 Create `backend/demo.py` with a Flask `Blueprint` under `/api`   
[x] 16.2 Implement `/api/hello` returning JSON `{ message: "Hello, world!" }`   
[x] 16.3 Register the blueprint in `backend/app.py`   
*Implements*: REQ-10  
*Description*: Add `/api/hello` returning JSON `{ message: "Hello, world!" }` using a blueprint/module structure.  
*Acceptance Criteria*:
- `GET /api/hello` returns 200 and JSON with `message: "Hello, world!"`  
- Route organized under a blueprint/module to model future demos
### TASK-17: Scaffold frontend with Vite React TypeScript
`Status`: COMPLETED
[x] 17.1 Create `frontend/` structure with TypeScript React app skeleton   
[x] 17.2 Add `package.json` with Vite React TS scripts and deps   
[x] 17.3 Add `tsconfig.json` and `index.html`   
[x] 17.4 Implement `src/main.tsx` and `src/App.tsx` with link to `/hello`   
[x] 17.5 Add minimal `vite.config.ts` (proxy to be added later)   
*Implements*: REQ-11  
*Description*: Initialize Vite React TS project in `frontend/` with root route `/` showing a link to `/hello`.  
*Acceptance Criteria*:
- App starts at `http://localhost:5173/`  
- Home page renders and link to `/hello` is visible
### TASK-18: Implement Hello route in frontend
`Status`: COMPLETED
[x] 18.1 Create `src/routes/Hello.tsx` that fetches `/api/hello`   
[x] 18.2 Wire route `/hello` in router   
[x] 18.3 Render fetched `message` with loading and error states   
*Implements*: REQ-12  
*Description*: Create `/hello` page that fetches `/api/hello` and renders the `message` value.  
*Acceptance Criteria*:
- Navigating to `/hello` renders API result  
- Network call visible and successful in dev tools
### TASK-19: Configure dev proxy or CORS for seamless DX
`Status`: COMPLETED
[x] 19.1 Update `frontend/vite.config.ts` to proxy `/api` to backend   
[x] 19.2 Support override via `VITE_BACKEND_ORIGIN` env var   
[x] 19.3 Verify proxy paths leave frontend routes unaffected   
*Implements*: REQ-13, REQ-6  
*Description*: Configure Vite dev server to proxy `/api/*` to `http://localhost:5001` (preferred), or add Flask CORS to allow frontend origin.  
*Acceptance Criteria*:
- Frontend calls to `/api/*` succeed without CORS errors  
- Proxy target configurable via env (e.g., `VITE_BACKEND_ORIGIN`)
### TASK-20: Implement idempotent startup.sh
`Status`: COMPLETED
[x] 20.1 Create `startup.sh` with idempotent environment setup (uv/venv + deps)   
[x] 20.2 Start backend and frontend concurrently with env var overrides   
[x] 20.3 Add signal traps for graceful shutdown and cleanup   
*Implements*: REQ-5, REQ-8, REQ-6  
*Description*: Create root `startup.sh` that ensures `uv` installed, creates/activates `.venv/`, installs backend deps, installs frontend deps, starts backend + frontend concurrently, and traps signals to gracefully stop both.  
*Acceptance Criteria*:
- Re-running `./startup.sh` is safe and does not duplicate work  
- Ctrl-C stops both processes cleanly (no orphans)  
- Script variables allow overriding ports