# PRD-1: Flask + React/Vite Scaffold
Status: ACTIVE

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
*Status*: NEW  
*Pattern*: Initialization
*Statement*: WHEN setting up the project, THEN the repository SHALL contain `backend/`, `frontend/`, and a root `startup.sh`.
*Rationale*: Establish consistent layout for contributors.
*Fit*: Directories exist at repo root; `startup.sh` is present and executable.
*Priority*: Must  
*Implementing Task*: TASK-14 (COMPLETED)  
### REQ-6: Minimal Flask backend
*Status*: NEW  
*Pattern*: Service endpoint
*Statement*: WHEN the backend starts, THEN it SHALL expose `GET /api/health` returning `{ "status": "ok" }` and `GET /api/hello` returning `{ "message": "Hello from Flask" }`.
*Rationale*: Provide a simple, testable API for frontend integration.
*Fit*: Hitting endpoints returns 200 and expected JSON payloads; listens on `127.0.0.1:5000` by default.
*Priority*: Must  
*Implementing Task*: TASK-15 (COMPLETED)  
### REQ-7: Vite + React scaffold
*Status*: NEW  
*Pattern*: Initialization
*Statement*: WHEN the frontend is scaffolded, THEN it SHALL build and run via Vite with React 18 and TypeScript optional.
*Rationale*: Modern, fast DX.
*Fit*: `npm run dev` serves app on `:5173` and renders placeholder app shell.
*Priority*: Must  
*Implementing Task*: TASK-16 (COMPLETED)  
### REQ-8: Static Hello World page
*Status*: NEW  
*Pattern*: State-driven
*Statement*: WHEN a user navigates to `/hello-static`, THEN the frontend SHALL render a static "Hello, World!" message without any backend requests.
*Rationale*: Prove purely static route works.
*Fit*: Navigating to `/hello-static` in dev shows the expected static content.
*Priority*: Must  
*Implementing Task*: TASK-17 (COMPLETED)  
### REQ-9: Backend-powered Hello World page
*Status*: NEW  
*Pattern*: Event-driven
*Statement*: WHEN a user navigates to `/hello-api`, THEN the frontend SHALL fetch from `/api/hello` and display the backend-provided message.
*Rationale*: Validate frontend-backend integration path.
*Fit*: Page renders text that matches backend JSON `message` field; loading and error states handled minimally.
*Priority*: Must  
*Implementing Task*: TASK-17 (COMPLETED)  
### REQ-10: Vite dev proxy for API
*Status*: NEW  
*Pattern*: Configuration
*Statement*: WHEN running the frontend in development, THEN requests to `/api/*` SHALL proxy to `http://127.0.0.1:5000`.
*Rationale*: Avoid CORS complexity during development.
*Fit*: Frontend network tab shows requests to `/api/...` with successful responses from Flask without CORS errors.
*Priority*: Must  
*Implementing Task*: TASK-16 (COMPLETED)  
### REQ-11: Root `startup.sh` script (idempotent)
*Status*: NEW  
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
*Status*: NEW  
*Pattern*: Documentation
*Statement*: WHEN the scaffold is complete, THEN the repository SHALL include README instructions to run `startup.sh`, expected URLs, and troubleshooting tips for missing `uv`/Node.
*Rationale*: Enable quick onboarding.
*Fit*: README present at repo root with sections for prerequisites, first run, subsequent runs, URLs, and stop/cleanup.
*Priority*: Should  
*Implementing Task*: TASK-19 (COMPLETED)  

<!-- ReSpecT v0.1.0 -->