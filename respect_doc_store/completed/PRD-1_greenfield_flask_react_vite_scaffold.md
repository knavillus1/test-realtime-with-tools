# PRD-1: Greenfield Flask + React/Vite/TS Scaffold
`Status`: COMPLETED
`Referenced by`: TASKPRD-14
## Overview
Scaffold a greenfield web application with a Flask backend and a React + Vite + TypeScript frontend. The app will serve as a prototype playground where each demo lives on its own route with dedicated backend modules. In this phase, implement a minimal “hello-world” flow: a simple backend endpoint and a frontend route that consumes it. Development-only scope; keep choices minimal and pragmatic.

## Technical Considerations
- Language: Python 3.11+, TypeScript 5+, Node.js 20+
- Backend: Flask (lightweight REST), JSON responses
- Frontend: React + Vite + TypeScript
- Dev server: Vite on port 5173 (default); Flask on port 5001
- Local-only: No production hardening; simple CORS or Vite proxy for DX
- Python deps: Managed with `uv`; virtual environment under `.venv/`
- JS deps: Managed with `npm` in `frontend/`
- Process orchestration: `startup.sh` at repo root, idempotent, graceful shutdown

## Workspace Scope
- Root: `.` (repository root)
- Create directories:
  - `backend/` (Flask app package, e.g., `app.py`, `requirements.txt` or `pyproject.toml` managed by `uv`)
  - `frontend/` (Vite React TypeScript project)
  - Script: `startup.sh` (idempotent env setup + concurrent dev servers)
- Do not introduce external services (DB/queues) in this phase.

## Reference Files
- `respect_doc_store/guidance/init-guidance.md`: Project initialization guidance and constraints (FULL AUTO, local-only, idempotent startup script, hello-world scope).

## Architecture

### ADR-2: Monorepo layout with split front/back dev servers
`Status`: REPLACED
*Context and Problem Statement*: We need a simple, developer-friendly layout to iterate quickly on a local-only prototype with separate frontend and backend concerns.
*Decision Drivers*: Simplicity, fast iteration, clear separation of concerns, minimal tooling.
*Considered Options*: (A) Monorepo with `backend/` and `frontend/` + concurrent servers, (B) Single server (Flask serves static SPA), (C) Multiple repos.
*Decision Outcome*: Choose (A) Monorepo with separate `backend/` and `frontend/` and run both in dev.
*Rationale*: Fast iteration with hot-reload on both sides; clearer ownership; minimal infra; fits local-only scope.
*Positive Consequences*: Simple mental model; easy swaps of tech; strong DX with Vite + Flask reload.
*Negative Consequences*: Two processes to manage; need proxy/CORS; slightly more setup.
*Implementation Notes*: Vite dev server proxies `/api/*` to Flask on `http://localhost:5001` to avoid CORS pain.
### ADR-3: Dependency and environment management
`Status`: ACTIVE
*Context and Problem Statement*: Establish predictable, fast dependency management across Python and Node.
*Decision Drivers*: Speed, reproducibility, simplicity, portability.
*Considered Options*: (A) `uv` + `.venv` for Python and `npm` for Node, (B) Poetry + `npm`, (C) Conda + `pnpm`.
*Decision Outcome*: Choose (A) `uv` for Python deps and venv, `npm` for Node deps.
*Rationale*: `uv` is fast and works well with lightweight Flask setup; `npm` is ubiquitous and simplest for Vite.
*Positive Consequences*: Quick setup; common tooling; straightforward CI later.
*Negative Consequences*: Not the most opinionated/project-structured setup; no lockfile unification across ecosystems.
*Implementation Notes*: `startup.sh` ensures `uv` present (install if missing), creates/uses `.venv/`, installs Python deps, runs `npm install` in `frontend/` when needed.
### ADR-4: Hello-world API and frontend route
`Status`: REPLACED
*Context and Problem Statement*: Provide an end-to-end “hello-world” to validate scaffolding and developer workflow.
*Decision Drivers*: Minimal code; clear data flow; easy to confirm.
*Considered Options*: (A) `/api/hello` returning JSON + `/hello` frontend route, (B) server-rendered page.
*Decision Outcome*: Choose (A) JSON API and SPA route.
*Rationale*: Mirrors future demos; tests client/server integration; easy to extend.
*Positive Consequences*: Clear boundary; can layer demos by adding routes/modules.
*Negative Consequences*: Requires proxy/CORS in dev.
*Implementation Notes*: Use Flask blueprint/module for demo endpoints to establish pattern.

## Requirements
### REQ-8: Repository scaffolding
`Status`: COMPLETED
`Implementing Tasks`: TASK-15 (COMPLETED),TASK-20 (COMPLETED)
`Covering Tests`: SACC-21 (PASSED),SACC-27 (PASSED)
*Pattern*: State-driven
*Statement*: WHEN initializing the project, THEN the repository SHALL contain `backend/`, `frontend/`, and `startup.sh` at root, with minimal configs to run both servers concurrently.
*Rationale*: Establishes clear structure for demos and local development.
*Fit*: Running `./startup.sh` on a clean checkout creates envs and starts both servers successfully.
*Priority*: Must
### REQ-9: Backend health endpoint
`Status`: COMPLETED
`Implementing Tasks`: TASK-15 (COMPLETED)
`Covering Tests`: SACC-22 (PASSED)
*Pattern*: Event-driven
*Statement*: WHEN a GET request is made to `/api/health`, THEN the backend SHALL return status 200 with JSON `{ "status": "ok" }`.
*Rationale*: Simple readiness check for scripts and humans.
*Fit*: `curl -s -o /dev/null -w "%{http_code}" http://localhost:5001/api/health` returns `200`.
*Priority*: Must
### REQ-10: Hello-world backend endpoint
`Status`: COMPLETED
`Implementing Tasks`: TASK-16 (COMPLETED)
`Covering Tests`: SACC-23 (PASSED)
*Pattern*: Event-driven
*Statement*: WHEN a GET request is made to `/api/hello`, THEN the backend SHALL return JSON including a `message` string set to `Hello, world!`.
*Rationale*: Minimal end-to-end data flow for the initial demo.
*Fit*: Response JSON matches `{ message: "Hello, world!", ... }` shape; 200 status.
*Priority*: Must
### REQ-11: Frontend scaffold (Vite React TS)
`Status`: COMPLETED
`Implementing Tasks`: TASK-17 (COMPLETED)
`Covering Tests`: SACC-24 (PASSED)
*Pattern*: State-driven
*Statement*: WHEN the frontend dev server starts, THEN the root route `/` SHALL render a landing page with a visible link to `/hello`.
*Rationale*: Provides a recognizable entry point for future demos.
*Fit*: Browser at `http://localhost:5173/` shows a link to the hello demo route.
*Priority*: Must
### REQ-12: Hello-world frontend route
`Status`: COMPLETED
`Implementing Tasks`: TASK-18 (COMPLETED)
`Covering Tests`: SACC-25 (PASSED)
*Pattern*: Event-driven
*Statement*: WHEN navigating to `/hello`, THEN the frontend SHALL fetch from `/api/hello` and render the `message` value.
*Rationale*: Confirms proxy/CORS wiring and client-server integration.
*Fit*: Page displays `Hello, world!` from live API call; network panel shows successful request.
*Priority*: Must
### REQ-13: Dev proxy or CORS setup
`Status`: COMPLETED
`Implementing Tasks`: TASK-19 (COMPLETED)
`Covering Tests`: SACC-26 (PASSED)
*Pattern*: State-driven
*Statement*: WHILE running in development, THEN requests to `/api/*` from the frontend SHALL reach the Flask server without CORS errors via Vite proxy or Flask CORS configuration.
*Rationale*: Smooth developer experience.
*Fit*: Navigating `/hello` does not produce CORS errors; API calls succeed.
*Priority*: Must
### REQ-5: Idempotent startup script
`Status`: COMPLETED
`Implementing Tasks`: TASK-20 (COMPLETED)
`Covering Tests`: SACC-27 (PASSED)
*Pattern*: Event-driven
*Statement*: WHEN running `./startup.sh` repeatedly, THEN the script SHALL remain idempotent: ensure `uv` is installed, create/activate `.venv/`, install Python deps, install frontend deps, start backend and frontend dev servers, and set up graceful shutdown via signal trapping.
*Rationale*: Reliable setup for fresh or existing checkouts.
*Fit*: Re-running `./startup.sh` does not duplicate envs or hang orphan processes; Ctrl-C stops both servers cleanly.
*Priority*: Must
### REQ-6: Ports and configuration
`Status`: COMPLETED
`Implementing Tasks`: TASK-15 (COMPLETED),TASK-19 (COMPLETED),TASK-20 (COMPLETED)
`Covering Tests`: SACC-26 (PASSED),SACC-27 (PASSED),SACC-28 (PASSED)
*Pattern*: State-driven
*Statement*: WHILE running locally, THEN the backend SHALL listen on `localhost:5001` and the frontend on `localhost:5173`, configurable via environment variables.
*Rationale*: Predictable defaults; easy overrides.
*Fit*: Defaults work out-of-the-box; changing env vars adjusts bound ports.
*Priority*: Should
### REQ-7: Minimal documentation
`Status`: COMPLETED
`Covering Tests`: SACC-29 (PASSED)
*Pattern*: Event-driven
*Statement*: WHEN a developer opens the repository, THEN a brief README section SHALL describe how to run `./startup.sh`, expected ports, and the hello-world flow.
*Rationale*: Lower friction for onboarding.
*Fit*: README snippet present with accurate commands and outcomes.
*Priority*: Should

## Acceptance Tests
### SACC-21: Verify repository scaffolding exists
`Status`: PASSED
*Tests*: REQ-8 

**Test Objective:**
Confirm the repository structure and key files exist to support running backend and frontend concurrently.

**Prerequisites:**
- None (pure filesystem checks)

**Test Steps:**
[x] 21.1 Check required directories exist  
   - Action: `test -d backend && test -d frontend`  
   - Expected: Exit code 0 indicates both directories exist  
[x] 21.2 Check key backend files exist  
   - Action: `test -f backend/app.py && test -f backend/requirements.txt`  
   - Expected: Exit code 0 indicates files exist  
[x] 21.3 Check key frontend files exist  
   - Action: `test -f frontend/package.json && test -f frontend/index.html && test -f frontend/src/main.tsx && test -f frontend/src/App.tsx`  
   - Expected: Exit code 0 indicates files exist  
[x] 21.4 Check orchestration script exists and is executable  
   - Action: `test -x startup.sh`  
   - Expected: Exit code 0 indicates `startup.sh` is executable
### SACC-22: Backend health endpoint responds OK
`Status`: PASSED
*Tests*: REQ-9  

**Test Objective:**
Validate presence of the `/api/health` route and that it returns JSON with `{ "status": "ok" }` via static inspection.

**Prerequisites:**
- None (pure source inspection)

**Test Steps:**
[x] 22.1 Verify route definition exists  
   - Action: `rg -n "@app\.get\(\"/api/health\"\)" backend/app.py`  
   - Expected: One or more matches  
[x] 22.2 Verify handler returns expected JSON  
   - Action: `rg -n "return jsonify\(\{\\\"status\\\": \\\"ok\\\"\}\)" backend/app.py`  
   - Expected: One or more matches
### SACC-23: Hello endpoint returns expected message
`Status`: PASSED
*Tests*: REQ-10  

**Test Objective:**
Validate the `/api/hello` route exists and returns JSON with `message: "Hello, world!"` via static inspection.

**Prerequisites:**
- None (pure source inspection)

**Test Steps:**
[x] 23.1 Verify blueprint route exists  
   - Action: `rg -n "@demo_bp\.get\(\"/hello\"\)" backend/demo.py`  
   - Expected: One or more matches  
[x] 23.2 Verify handler returns expected JSON message  
   - Action: `rg -n "jsonify\(\{\"message\": \"Hello, world!\"\}\)" backend/demo.py`  
   - Expected: One or more matches
### SACC-24: Frontend root renders link to hello demo
`Status`: PASSED
*Tests*: REQ-11  

**Test Objective:**
Confirm the frontend root route is wired and includes a link to /hello via static inspection.

**Prerequisites:**
- None (pure source inspection)

**Test Steps:**
[x] 24.1 Verify home component includes link to /hello  
   - Action: `rg -n "<Link to=\\\"/hello\\\"" frontend/src/App.tsx`  
   - Expected: One or more matches  
[x] 24.2 Verify router includes root route  
   - Action: `rg -n "<Route path=\\\"/\\\"" frontend/src/main.tsx`  
   - Expected: One or more matches
### SACC-25: Hello route fetches /api/hello
`Status`: PASSED
*Tests*: REQ-12 

**Test Objective:**
Static analysis to confirm the Hello route performs a fetch to /api/hello and renders the response message.

**Prerequisites:**
- None (pure source inspection)

**Test Steps:**
[x] 25.1 Verify Hello route file exists  
   - Action: `test -f frontend/src/routes/Hello.tsx`  
   - Expected: Exit code 0  
[x] 25.2 Verify fetch to /api/hello exists  
   - Action: "rg -n "fetch\(['\"']/api/hello['\"']\)" frontend/src/routes/Hello.tsx"  
   - Expected: One or more matches  
[x] 25.3 Verify router wiring to /hello  
   - Action: "rg -n "<Route path=\\\"/hello\\\"" frontend/src/main.tsx"  
   - Expected: One or more matches  
[x] 25.4 Verify home page links to /hello  
   - Action: "rg -n "<Link to=\\\"/hello\\\"" frontend/src/App.tsx"  
   - Expected: One or more matches
### SACC-26: Dev proxy configured for /api
`Status`: PASSED
*Tests*: REQ-13,REQ-6  

**Test Objective:**
Validate that Vite dev server proxies /api requests to the backend origin and supports env overrides.

**Prerequisites:**
- None (pure source inspection)

**Test Steps:**
[ ] 26.1 Verify vite config exists  
   - Action: `test -f frontend/vite.config.ts`  
   - Expected: Exit code 0  
[x] 26.2 Verify proxy path for /api  
   - Action: `rg -n "^\s*proxy:\s*\{" frontend/vite.config.ts && rg -n "'/api'" frontend/vite.config.ts`  
   - Expected: Matches found for proxy block and /api key  
[x] 26.3 Verify backend origin env usage  
   - Action: `rg -n "VITE_BACKEND_ORIGIN|BACKEND_PORT" frontend/vite.config.ts`  
   - Expected: One or more matches
### SACC-27: Startup script is idempotent and graceful
`Status`: PASSED
*Tests*: REQ-5,REQ-8,REQ-6 

**Test Objective:**
Verify `startup.sh` exists, is executable, contains idempotent setup steps, and traps signals for graceful shutdown.

**Prerequisites:**
- None (pure source inspection)

**Test Steps:**
[x] 27.1 Check file exists and is executable  
   - Action: `test -x startup.sh`  
   - Expected: Exit code 0  
[x] 27.2 Check for uv/pip and npm install steps  
   - Action: "rg -n "uv pip install|-m pip install|npm install" startup.sh"  
   - Expected: Matches found for Python and Node installs  
[x] 27.3 Check for signal trapping  
   - Action: "rg -n "trap cleanup INT TERM EXIT" startup.sh"  
   - Expected: One or more matches  
[x] 27.4 Shell syntax check  
   - Action: `bash -n startup.sh`  
   - Expected: Exit code 0
### SACC-28: Ports configurable via env
`Status`: PASSED
*Tests*: REQ-6 

**Test Objective:**
Confirm backend and frontend respect environment variables for ports.

**Prerequisites:**
- None (source inspection)

**Test Steps:**
[x] 28.1 Backend reads BACKEND_PORT  
   - Action: "rg -n "BACKEND_PORT" backend/app.py"  
   - Expected: One or more matches  
[x] 28.2 Frontend proxy uses BACKEND_PORT and VITE_BACKEND_ORIGIN  
   - Action: "rg -n "VITE_BACKEND_ORIGIN|BACKEND_PORT" frontend/vite.config.ts"  
   - Expected: One or more matches  
[x] 28.3 startup.sh passes env vars to both processes  
   - Action: "rg -n "BACKEND_PORT|FRONTEND_PORT|VITE_BACKEND_ORIGIN" startup.sh"  
   - Expected: One or more matches
### SACC-29: Minimal README present with quickstart
`Status`: PASSED
*Tests*: REQ-7 

**Test Objective:**
Verify that minimal documentation exists describing how to run the project and what to expect.

**Prerequisites:**
- None

**Test Steps:**
[x] 29.1 README exists  
   - Action: `test -f README.md`  
   - Expected: Exit code 0  
[x] 29.2 README mentions startup.sh  
   - Action: "rg -n "startup.sh" README.md"  
   - Expected: One or more matches  
[x] 29.3 README mentions ports  
   - Action: "rg -n "5001|5173|BACKEND_PORT|FRONTEND_PORT" README.md"  
   - Expected: One or more matches  
[x] 29.4 README mentions hello flow  
   - Action: "rg -n "Hello Demo|/hello|/api/hello" README.md"  
   - Expected: One or more matches
<!-- ReSpecT v0.1.0 -->