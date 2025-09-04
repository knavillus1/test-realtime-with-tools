# TASKPRD-8: Greenfield Scaffold Implementation Tasks
`Status`: COMPLETED
*Parent*: PRD-1: Greenfield Web App Scaffold (Flask + React + Vite + TypeScript)  

## Workspace Scope
- Root: `/Users/kevinsullivan/code/test-app`
- Adds: `backend/` (Flask), `frontend/` (React + Vite + TS), `startup.sh` at repo root
- Out of scope: containerization, CI/CD, databases, user auth, production builds/deployment

## Pre-Development Project Tree
Greenfield

## Relevant Files
[Existing files to reference during development, including critical and key components involved but not modified, and all reference files specified in the parent PRD.]

### Proposed New Files
- `backend/app.py` - Minimal Flask app exposing `GET /api/hello` returning JSON message
- `backend/requirements.txt` - Backend Python dependencies (`Flask`)
- `frontend/package.json` - Frontend package manifest (React, Vite, TypeScript)
- `frontend/tsconfig.json` - TypeScript configuration
- `frontend/vite.config.ts` - Vite dev server proxy configuration (`/api` → `http://127.0.0.1:5000`)
- `frontend/index.html` - Vite entry HTML
- `frontend/src/main.tsx` - React app bootstrap
- `frontend/src/App.tsx` - Landing page component that fetches `/api/hello`
- `startup.sh` - Idempotent bootstrap and orchestrator for backend and frontend dev servers

### Existing Files Modified
- None initially

## Implementation Tasks

### TASK-9: Initialize Flask backend with /api/hello
`Status`: COMPLETED
[x] 9.1 Create backend package and Flask app skeleton   
[x] 9.2 Implement /api/hello endpoint returning JSON   
[x] 9.3 Add backend/requirements.txt with Flask dependency   
[x] 9.4 Quick import smoke-test locally   
*Implements*: REQ-3,REQ-7  
*Description*: Create a minimal Flask app under `backend/` with an API route `GET /api/hello` that returns JSON `{ "message": "Hello from Flask" }` and runs on port 5000.  
*Acceptance Criteria*:
- File `backend/app.py` defines a Flask app mounted at `/api` with route `/api/hello`  
- Running backend alone (`flask run` in `.venv`, port 5000) returns HTTP 200 and JSON message via `curl http://127.0.0.1:5000/api/hello`  
- Python runtime is 3.11 under `.venv/` managed by `uv`  
*Reference*:
### TASK-10: Scaffold React + Vite + TypeScript frontend
`Status`: COMPLETED
[x] 10.1 Create frontend project structure and configs   
[x] 10.2 Add React app entry (main.tsx, App.tsx)   
[x] 10.3 Add Vite base config (without proxy)   
[x] 10.4 Add package.json scripts and TS config   
[x] 10.5 Static sanity pass for type-safety   
*Implements*: REQ-4,REQ-7  
*Description*: Create a React + Vite + TypeScript app under `frontend/` with a landing page that fetches `/api/hello` and renders the returned `message`.  
*Acceptance Criteria*: 
- Running `npm run dev` starts Vite dev server on port 5173  
- Landing page fetches `/api/hello` without console errors and renders the message  
- TypeScript builds cleanly with no type errors  
*Reference*:
### TASK-11: Configure Vite dev proxy for /api
`Status`: COMPLETED
[x] 11.1 Add proxy config to vite.config.ts   
[x] 11.2 Confirm config loads and types compile   
[x] 11.3 Note test via curl to /api/hello   
*Implements*: REQ-5  
*Description*: Configure `frontend/vite.config.ts` `server.proxy` to forward `/api/*` to `http://127.0.0.1:5000`.  
*Acceptance Criteria*:
- `curl -s http://127.0.0.1:5173/api/hello` returns the backend JSON via the Vite proxy (status 200)  
- No CORS errors appear in the browser console during development  
*Reference*:
### TASK-12: Implement idempotent startup.sh with graceful shutdown
`Status`: COMPLETED
[x] 12.1 Create startup.sh skeleton with strict mode and trap   
[x] 12.2 Detect/install uv; create/use .venv with Python 3.11   
[x] 12.3 Install backend deps via uv pip   
[x] 12.4 Install frontend deps via npm   
[x] 12.5 Launch Flask and Vite; graceful shutdown on Ctrl+C   
*Implements*: REQ-6,REQ-7  
*Description*: Provide `startup.sh` at repo root to install `uv` if missing, create/use `.venv` with Python 3.11, install backend Python deps, install frontend npm deps, start Flask (5000) and Vite (5173) concurrently, and trap Ctrl+C to terminate both processes cleanly.  
*Acceptance Criteria*:
- Running `./startup.sh` twice results in a working environment without errors or duplicate processes  
- Ctrl+C stops both servers promptly and returns to the shell  
- Script targets macOS (zsh/bash)  
*Reference*:
### TASK-13: Verify end-to-end integration
`Status`: COMPLETED
[x] 13.1 Start servers using ./startup.sh   
[x] 13.2 Verify backend: curl 127.0.0.1:5000/api/hello   
[x] 13.3 Verify via proxy: curl 127.0.0.1:5173/api/hello   
[x] 13.4 Verify UI renders message at 127.0.0.1:5173   
*Implements*: REQ-3,REQ-4,REQ-5  
*Description*: With both servers running, validate that the frontend landing page displays the message fetched from `/api/hello` via the Vite proxy.  
*Acceptance Criteria*:
- Visiting `http://127.0.0.1:5173` displays the backend-provided message  
- Network tab shows a successful request to `/api/hello` with 200 response  
- `curl -s http://127.0.0.1:5173/api/hello` returns the same JSON as the backend  
*Reference*:
### TASK-14: Document environment targets and usage
`Status`: COMPLETED
[x] 14.1 Add README with env targets and prerequisites   
[x] 14.2 Document startup.sh usage and ports   
[x] 14.3 Add verification steps and troubleshooting   
*Implements*: REQ-7,REQ-6  
*Description*: Add brief developer documentation describing environment targets (macOS, zsh/bash, Python 3.11 via `uv`, npm), how to run `startup.sh`, and troubleshooting common issues.  
*Acceptance Criteria*:
- Documentation is present (e.g., `README.md`) with clear setup and run instructions  
- Notes confirm no Windows-specific steps, and identify ports 5000/5173  
- Version checks (`python --version` in `.venv`, `node -v`, `npm -v`) are described  
*Reference*:

<!-- ReSpecT v0.1.0 -->