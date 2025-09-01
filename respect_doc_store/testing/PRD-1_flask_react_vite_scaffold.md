# PRD-1: Flask + React/Vite Scaffold
Status: TESTING

## Overview
Greenfield scaffolding for a two-tier web app with a Flask backend and a React (Vite) frontend. Scope includes:
- Initial project layout with `backend/` (Flask) and `frontend/` (React/Vite)
- Two "Hello World" pages:
  - One static page rendered entirely on the frontend
  - One dynamic page that displays content served from the Flask backend
- A single `startup.sh` at project root that is idempotent and:
  - Creates/uses a Python virtual environment
  - Installs Python dependencies with `uv`
  - Installs frontend dependencies
  - Starts the backend and frontend dev servers for user testing

## Technical Considerations
- Language/Runtime: Python 3.11+ (Flask), Node.js 18+ (Vite/React)
- Backend: Flask minimal app, JSON endpoints, dev server on `:5000`
- Frontend: React 18 via Vite, dev server on `:5173`
- Dependency tooling: `uv` for Python dependency resolution and venv management; `npm` for frontend
- Dev integration: Prefer Vite dev-server proxy (`/api` → Flask) to avoid CORS in development
- Ports/URLs: Frontend http://localhost:5173, Backend http://localhost:5000
- Idempotence: Re-running `startup.sh` must be safe; should reuse existing environments and not duplicate processes

## Workspace Scope
- Project root (PROJECT_ROOT): `/Users/kevinsullivan/code/test-app`
- New code and files will reside under:
  - `backend/` — Flask app, dependencies, and minimal config
  - `frontend/` — React/Vite app and config
  - `startup.sh` — root-level script to provision and start both tiers

## Reference Files
- None provided

## Architecture

### ADR-2: Monorepo Layout and Process Model

**Context and Problem Statement**
We need a clear, minimal repo layout that supports fast local development and easy onboarding.

**Decision Drivers**
- Simple mental model for junior contributors
- Clear separation of frontend and backend concerns
- Fast local iteration with minimal tooling

**Considered Options**
1. Single repo with `backend/` and `frontend/` directories
2. Separate repos for frontend and backend

**Decision Outcome**
Chosen option: Single repo with top-level `backend/` and `frontend/` directories.

**Rationale**
Simplifies onboarding and cross-tier changes. Avoids cross-repo coordination for this small scope.

**Positive Consequences**
- One place to clone and run
- Straightforward scripting and docs

**Negative Consequences**
- Larger repo over time
- Requires conventions to keep boundaries clear

**Implementation Notes**
- Root contains `startup.sh`, shared `.gitignore`, and top-level README
- Each tier owns its own dependency manifests

### ADR-3: Dev Integration via Vite Proxy

**Context and Problem Statement**
We need a smooth local dev experience between Vite (frontend) and Flask (backend) without CORS pain.

**Decision Drivers**
- Minimize dev-time cross-origin complexity
- Keep configuration simple for juniors

**Considered Options**
1. Allow CORS on Flask and call it directly from Vite
2. Configure Vite dev-server to proxy `/api` → Flask

**Decision Outcome**
Chosen option: Vite proxy `/api` to Flask on `http://127.0.0.1:5000` in dev.

**Rationale**
No CORS headers needed, cleaner frontend code during development.

**Positive Consequences**
- Frontend fetches `/api/...` consistently
- No CORS configuration in Flask for dev

**Negative Consequences**
- Must keep proxy config updated if backend port changes

**Implementation Notes**
- Configure Vite `server.proxy = { '/api': 'http://127.0.0.1:5000' }`

### ADR-4: Python Dependencies and Venv with `uv`

**Context and Problem Statement**
We need reproducible Python dependency management and venv creation that is fast and ergonomic.

**Decision Drivers**
- Speed, reliability, and simplicity for juniors
- Scriptable and idempotent for `startup.sh`

**Considered Options**
1. `pip` + `python -m venv`
2. `poetry`
3. `uv` (resolver + venv tooling)

**Decision Outcome**
Chosen option: `uv` for venv and dependency install.

**Rationale**
Fast resolver, modern UX, straightforward scripting.

**Positive Consequences**
- Quick, consistent installs
- Clear commands for script automation

**Negative Consequences**
- Requires local `uv` installation

**Implementation Notes**
- `startup.sh` checks for `uv` and provides guidance if missing
- Use `.venv/` at repo root to avoid nested venvs

## Requirements

### REQ-5: Create initial project structure
*Status*: TESTING  
*Pattern*: Initialization
*Statement*: WHEN setting up the project, THEN the repository SHALL contain `backend/`, `frontend/`, and a root `startup.sh`.
*Rationale*: Establish consistent layout for contributors.
*Fit*: Directories exist at repo root; `startup.sh` is present and executable.
*Priority*: Must  
*Implementing Task*: TASK-14 (COMPLETED)
### REQ-6: Minimal Flask backend
*Status*: TESTING  
*Pattern*: Service endpoint
*Statement*: WHEN the backend starts, THEN it SHALL expose `GET /api/health` returning `{ "status": "ok" }` and `GET /api/hello` returning `{ "message": "Hello from Flask" }`.
*Rationale*: Provide a simple, testable API for frontend integration.
*Fit*: Hitting endpoints returns 200 and expected JSON payloads; listens on `127.0.0.1:5000` by default.
*Priority*: Must  
*Implementing Task*: TASK-15 (COMPLETED)
### REQ-7: Vite + React scaffold
*Status*: TESTING  
*Pattern*: Initialization
*Statement*: WHEN the frontend is scaffolded, THEN it SHALL build and run via Vite with React 18 and TypeScript optional.
*Rationale*: Modern, fast DX.
*Fit*: `npm run dev` serves app on `:5173` and renders placeholder app shell.
*Priority*: Must  
*Implementing Task*: TASK-16 (COMPLETED)
### REQ-8: Static Hello World page
*Status*: TESTING  
*Pattern*: State-driven
*Statement*: WHEN a user navigates to `/hello-static`, THEN the frontend SHALL render a static "Hello, World!" message without any backend requests.
*Rationale*: Prove purely static route works.
*Fit*: Navigating to `/hello-static` in dev shows the expected static content.
*Priority*: Must  
*Implementing Task*: TASK-17 (COMPLETED)
### REQ-9: Backend-powered Hello World page
*Status*: TESTING  
*Pattern*: Event-driven
*Statement*: WHEN a user navigates to `/hello-api`, THEN the frontend SHALL fetch from `/api/hello` and display the backend-provided message.
*Rationale*: Validate frontend-backend integration path.
*Fit*: Page renders text that matches backend JSON `message` field; loading and error states handled minimally.
*Priority*: Must  
*Implementing Task*: TASK-17 (COMPLETED)
### REQ-10: Vite dev proxy for API
*Status*: TESTING  
*Pattern*: Configuration
*Statement*: WHEN running the frontend in development, THEN requests to `/api/*` SHALL proxy to `http://127.0.0.1:5000`.
*Rationale*: Avoid CORS complexity during development.
*Fit*: Frontend network tab shows requests to `/api/...` with successful responses from Flask without CORS errors.
*Priority*: Must  
*Implementing Task*: TASK-16 (COMPLETED)
### REQ-11: Root `startup.sh` script (idempotent)
*Status*: TESTING  
*Pattern*: Automation
*Statement*: WHEN `startup.sh` is executed, THEN it SHALL:
  1) Ensure a Python venv at `.venv/` via `uv` (create if missing),
  2) Install backend Python dependencies via `uv` (skip if unchanged),
  3) Install frontend dependencies via `npm ci` if lockfile exists (fallback `npm install`),
  4) Start Flask dev server on `:5000` and Vite on `:5173`,
  5) Be safe to re-run without breaking existing environments or duplicating installs.
*Rationale*: One-command onboarding and demo experience.
*Fit*: Re-running the script does not recreate venv unnecessarily, reuses installed deps, and launches both servers; script exits with helpful messages and URLs.
*Priority*: Must  
*Implementing Task*: TASK-18 (COMPLETED)
### REQ-12: Basic documentation
*Status*: TESTING  
*Pattern*: Documentation
*Statement*: WHEN the scaffold is complete, THEN the repository SHALL include README instructions to run `startup.sh`, expected URLs, and troubleshooting tips for missing `uv`/Node.
*Rationale*: Enable quick onboarding.
*Fit*: README present at repo root with sections for prerequisites, first run, subsequent runs, URLs, and stop/cleanup.
*Priority*: Should  
*Implementing Task*: TASK-19 (COMPLETED)

## Acceptance Tests
### SACC-20: Repo structure and docs present
*Status*: NEW  
*Tests*: REQ-5,REQ-12 

**Test Objective:**
Verify repository layout matches PRD and documentation exists to run the app.

**Prerequisites:**
- In project root `/Users/kevinsullivan/code/test-app`
- Shell access with `bash`/`zsh`

**Test Steps:**
[ ] 20.1 Check required directories and files exist
   - Expected: `backend/`, `frontend/` directories exist; `startup.sh` exists and is executable
[ ] 20.2 Check README includes quickstart and URLs
   - Expected: `README.md` mentions `startup.sh`, `http://localhost:5173`, and `http://127.0.0.1:5000`
[ ] 20.3 Check .gitignore contains entries
   - Expected: `.gitignore` includes `.venv/`, `node_modules/`, `dist/`, `__pycache__/`
[ ] 20.4 Verify PRD file present in doc store
   - Expected: `respect_doc_store/PRD-1_flask_react_vite_scaffold.md` exists
### SACC-21: Backend API endpoints respond
*Status*: NEW  
*Tests*: REQ-6 

**Test Objective:**
Confirm Flask backend serves /api/health and /api/hello with expected JSON.

**Prerequisites:**
- Python 3.11+ and Node 18+ installed
- Terminal in project root

**Test Steps:**
[ ] 21.1 Start dev environment with startup.sh
   - Expected: Backend listens on 127.0.0.1:5000 and logs startup
[ ] 21.2 GET /api/health returns status ok
   - Expected: HTTP 200 with body `{ "status": "ok" }`
[ ] 21.3 GET /api/hello returns greeting
   - Expected: HTTP 200 with body `{ "message": "Hello from Flask" }`
[ ] 21.4 No CORS errors for API endpoints (direct access)
   - Expected: Direct curl requests succeed without errors
### SACC-22: startup.sh is idempotent
*Status*: NEW  
*Tests*: REQ-11 

**Test Objective:**
Validate `startup.sh` can be re-run safely and reuses environments.

**Prerequisites:**
- Python 3.11+, Node 18+
- Terminal in project root

**Test Steps:**
[ ] 22.1 Run `./startup.sh` for initial setup
   - Expected: Creates `.venv/` if missing; installs backend deps; installs frontend deps; starts both servers
[ ] 22.2 Re-run `./startup.sh` without cleaning
   - Expected: Reuses `.venv/`; skips unnecessary installs; does not duplicate processes; provides clear output
[ ] 22.3 Verify both servers reachable
   - Expected: `curl http://127.0.0.1:5000/api/health` returns `{ "status": "ok" }`; `curl http://localhost:5173/` returns HTML
[ ] 22.4 Stop servers per instructions (if provided)
   - Expected: Clean shutdown or manual kill instructions documented
### SACC-23: Frontend dev server and API proxy work
*Status*: NEW  
*Tests*: REQ-7,REQ-10 

**Test Objective:**
Ensure Vite dev server runs and proxies `/api/*` to Flask backend.

**Prerequisites:**
- Backend and frontend started via `./startup.sh`

**Test Steps:**
[ ] 23.1 Verify Vite dev server responds
   - Expected: `curl -s http://localhost:5173/` returns HTML with `<div id="root">` and Vite/React assets
[ ] 23.2 Verify proxy for /api/health
   - Expected: `curl -s http://localhost:5173/api/health` returns `{ "status": "ok" }`
[ ] 23.3 Verify proxy for /api/hello
   - Expected: `curl -s http://localhost:5173/api/hello` returns `{ "message": "Hello from Flask" }`
[ ] 23.4 Confirm no CORS-related errors appear in network fetches (dev)
   - Expected: Requests succeed via proxy without CORS headers
### UACC-24: Static Hello page renders
*Status*: NEW  
*Tests*: REQ-8 

**Test Objective:**
A user can navigate to `/hello-static` and see a static "Hello, World!" message.

**Prerequisites:**
- Dev servers started via `./startup.sh`
- Web browser available on localhost

**Test Steps:**
[ ] 24.1 Open http://localhost:5173/hello-static in a browser
   - Expected: Page loads without errors
[ ] 24.2 Verify static message content
   - Expected: The page contains the text "Hello, World!"
[ ] 24.3 Navigate away and back to the route
   - Expected: Message persists; no console errors
[ ] 24.4 Refresh the page
   - Expected: Message still displays as expected
### UACC-25: API Hello page renders backend message
*Status*: NEW  
*Tests*: REQ-9 

**Test Objective:**
A user can navigate to `/hello-api` and see the message fetched from the Flask backend.

**Prerequisites:**
- Dev servers started via `./startup.sh`
- Web browser available on localhost

**Test Steps:**
[ ] 25.1 Open http://localhost:5173/hello-api in a browser
   - Expected: Page loads with a visible loading state briefly
[ ] 25.2 Verify backend message displays
   - Expected: The page contains the text "Hello from Flask"
[ ] 25.3 Simulate temporary backend outage (optional)
   - Expected: Page shows minimal error state and recovers when backend is reachable
[ ] 25.4 Refresh the page
   - Expected: Message displays consistently with no console errors
<!-- ReSpecT v0.1.0 -->