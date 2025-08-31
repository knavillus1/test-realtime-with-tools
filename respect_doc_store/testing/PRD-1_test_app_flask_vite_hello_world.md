# PRD-1: Test App (Flask + Vite) Hello World PRD
Status: TESTING
Referenced by: TASKPRD-8

## Overview
Requirements for a minimal, non-production test web app demonstrating the ReSpecT system with a Flask backend and a React/Vite frontend. The app will display "Hello, World!" at the root route and expose a backend health check endpoint.

## Technical Considerations
- Language/Runtime: Python 3.11+, Node.js 18+
- Backend: Flask 3.x (minimal app factory or single-file app)
- Frontend: React 18 + Vite 5 (TypeScript optional, default to JavaScript)
- Dev servers: Flask on http://localhost:5000, Vite on http://localhost:5173
- Dev proxy: Vite proxies `/api` to Flask during development
- No database, authentication, routing beyond root, Docker, CI/CD, or deployment
-. Dependency install: Use `uv` for Python backend dependencies and `npm` for frontend
- Dev setup script: Root-level `setup.sh` orchestrates idempotent setup and starts both servers

## Workspace Scope
- Project root: `/Users/kevinsullivan/code/ReSpecT-MCP/test_app_root`
- In-scope: Minimal backend and frontend scaffolding required for Hello World UI and `/api/health` endpoint
- Out-of-scope: Persistence, multi-route navigation, auth, testing beyond manual verification, production hardening, deployment automation

## Reference Files
- None at this time (new greenfield project under the specified root)

## Architecture

### ADR-2: Minimal App Architecture (Flask backend, React/Vite frontend)

**Context and Problem Statement**
We need a simple, conventional stack to demonstrate a working full-stack "Hello World" example with distinct frontend and backend components without production concerns.

**Decision Drivers**
- Minimize setup complexity and time-to-first-run
- Use well-known tools with strong defaults
- Keep clear separation between frontend and backend
- Avoid unnecessary infrastructure (DB, containers, CI) for this demo

**Considered Options**
1. Flask backend + React/Vite frontend (separate dev servers with proxy)
2. FastAPI backend + React/Vite frontend
3. Node/Express backend + React/Vite frontend
4. Monolithic Flask with server-side templates only

**Decision Outcome**
Chosen option: Flask backend + React/Vite frontend with a Vite dev proxy.

**Rationale**
Flask is minimal and familiar for a quick API; React/Vite provides a fast DX for the frontend. Using a proxy removes CORS friction during development while keeping the two apps decoupled.

**Positive Consequences**
- Very low cognitive and setup overhead
- Clear front/back separation mirrors common production patterns
- Quick iteration with hot-reload on both sides

**Negative Consequences**
- Two dev servers to manage
- No opinionated structure or tooling beyond basics

**Implementation Notes**
- Backend structure: `backend/app.py` exposing `GET /api/health -> {"status":"ok"}`
- Frontend structure: `frontend/` Vite React app; call `/api/health` on load and show status
- Dev proxy: Configure `vite.config.js` to proxy `/api` to `http://localhost:5000`
- Scripts: `npm run dev` (frontend) and `flask run` (backend)

## Requirements

### REQ-3: Frontend Hello World display
*Status*: TESTING  
*Pattern*: State-driven  
*Statement*: WHILE a user visits `/`, THEN the app SHALL display the text "Hello, World!" on the page.  
*Rationale*: Confirms frontend scaffolding and render pipeline.  
*Fit*: The DOM contains the exact substring "Hello, World!".  
*Priority*: Must
### REQ-4: Backend health endpoint
*Status*: TESTING  
*Pattern*: Event-driven  
*Statement*: WHEN a client issues `GET /api/health`, THEN the server SHALL respond `200 OK` with JSON `{ "status": "ok" }`.  
*Rationale*: Confirms backend scaffolding and API surface.  
*Fit*: Response status is 200 and JSON body has key `status` with value `"ok"`.  
*Priority*: Must
### REQ-5: Development servers
*Status*: TESTING  
*Pattern*: State-driven  
*Statement*: WHILE developing, THEN the project SHALL support running Flask at `http://localhost:5000` and Vite at `http://localhost:5173`.  
*Rationale*: Enables independent, fast iteration.  
*Fit*: `flask run` starts backend successfully; `npm run dev` starts frontend successfully.  
*Priority*: Must
### REQ-6: Frontend dev proxy to backend
*Status*: TESTING  
*Pattern*: Event-driven  
*Statement*: WHEN the frontend requests paths beginning with `/api` during development, THEN the Vite dev server SHALL proxy them to `http://localhost:5000`.  
*Rationale*: Avoids CORS and simplifies local API calls.  
*Fit*: `fetch('/api/health')` from the frontend succeeds without CORS errors and returns `{ "status": "ok" }`.  
*Priority*: Must
### REQ-7: Idempotent root-level setup.sh for dev
*Status*: TESTING  
*Pattern*: Event-driven  
*Statement*: WHEN a developer runs `./setup.sh` at the project root, THEN the script SHALL create or reuse a Python virtual environment using `uv`, install backend dependencies, install frontend dependencies, and start the Flask API and Vite dev servers for testing. The script SHALL be safe to re-run without adverse side effects.  
*Rationale*: Enables one-step onboarding and consistent local runs.  
*Fit*: Running `./setup.sh` twice in succession completes without error or duplicate servers; after completion, `GET http://localhost:5000/api/health` returns `{ "status": "ok" }` and `http://localhost:5173` renders "Hello, World!". If `uv` is not installed, the script clearly instructs the user how to install it.  
*Priority*: Must

## Acceptance Tests
### SACC-15: Backend health endpoint returns ok
*Status*: NEW  
*Tests*: REQ-4 

**Test Objective:**
Validate that the Flask backend exposes GET /api/health and returns HTTP 200 with JSON {"status":"ok"}.

**Prerequisites:**
- Project workspace exists at /Users/kevinsullivan/code/ReSpecT-MCP/test_app_root
- Python and Flask dependencies installed for backend; curl available in shell
- Flask dev server running at http://localhost:5000 (if not running, start via `./setup.sh` from project root)

**Test Steps:**
[ ] 15.1 curl http://localhost:5000/api/health
   - Expected: HTTP 200 and body contains JSON with key "status" value "ok"
[ ] 15.2 curl -s -D - http://localhost:5000/api/health | head -n1
   - Expected: First status line contains "200"
[ ] 15.3 curl -s -D - http://localhost:5000/api/health | grep -i "content-type"
   - Expected: Header includes "application/json"
[ ] 15.4 curl -s http://localhost:5000/api/health | grep '"status"\s*:\s*"ok"'
   - Expected: Output matches a JSON object where status is "ok"
### SACC-16: Frontend Hello World renders and dev proxy works
*Status*: NEW  
*Tests*: REQ-3, REQ-6 

**Test Objective:**
Verify that the frontend renders "Hello, World!" at / and that the Vite dev server proxies /api requests to the Flask backend.

**Prerequisites:**
- Project workspace exists at /Users/kevinsullivan/code/ReSpecT-MCP/test_app_root
- Node.js and npm installed; curl available in shell
- Both dev servers running (Vite at http://localhost:5173, Flask at http://localhost:5000). If not running, execute `./setup.sh` at project root.

**Test Steps:**
[ ] 16.1 curl -s http://localhost:5173 | grep -i "Hello, World!"
   - Expected: Root HTML contains the exact substring "Hello, World!"
[ ] 16.2 curl -s -o /dev/null -w "%{http_code}" http://localhost:5173
   - Expected: Returns HTTP 200
[ ] 16.3 curl -s http://localhost:5173/api/health | grep '"status"\s*:\s*"ok"'
   - Expected: Returns JSON from backend via Vite proxy where status is "ok"
[ ] 16.4 curl -s -D - http://localhost:5173/api/health | grep -i "content-type"
   - Expected: Header includes "application/json" indicating proxied API response
### SACC-17: Idempotent setup.sh launches dev servers
*Status*: NEW  
*Tests*: REQ-5, REQ-7 

**Test Objective:**
Demonstrate that the root-level setup.sh script is idempotent and brings up both Flask and Vite dev servers reliably.

**Prerequisites:**
- Project workspace exists at /Users/kevinsullivan/code/ReSpecT-MCP/test_app_root
- `uv` (Python) and Node.js + npm installed; curl available in shell
- Ports 5000 and 5173 free (or existing dev servers will be reused)

**Test Steps:**
[ ] 17.1 From project root, run `./setup.sh` and wait for completion
   - Expected: Script completes without errors and outputs instructions/URLs; servers are running
[ ] 17.2 Verify backend: curl -s http://localhost:5000/api/health | grep '"status"\s*:\s*"ok"'
   - Expected: Health endpoint returns JSON with status "ok"
[ ] 17.3 Verify frontend: curl -s http://localhost:5173 | grep -i "Hello, World!"
   - Expected: Frontend page contains "Hello, World!"
[ ] 17.4 Re-run `./setup.sh` immediately a second time
   - Expected: Script is idempotent: no duplicate installations or failures; endpoints from steps 3.2 and 3.3 remain healthy
<!-- ReSpecT v0.1.0 -->