# PRD-1: Greenfield Monorepo (Flask API + React/Vite UI)
Status: ACTIVE

## Overview
Create a minimal, working monorepo at the workspace root that includes:
- A Python Flask backend exposing a simple JSON endpoint that returns a "hello" message.
- A React + Vite frontend that fetches and displays the message from the backend.
- An idempotent `startup.sh` script to set up dependencies with `uv` from scratch and start both services for one-click testing.

The goal is a clean, reproducible developer experience where a new contributor can run a single command and see the frontend display content delivered from the backend.

## Technical Considerations
- Language: Python 3.12+ for backend; Node.js 20+ for frontend.
- Backend Framework: Flask (with `flask-cors` for local dev).
- Frontend Framework/Tooling: React 18+, Vite dev server.
- Package/Environment: `uv` for Python dependency management and virtualenv; `npm` for frontend dependencies.
- Local Dev Ports: Backend `:8000` (or available), Frontend `:5173` (Vite default).
- CORS: Enabled on backend for the frontend origin in dev.
- Concurrency: `startup.sh` runs backend and frontend concurrently; pressing Ctrl-C stops both.
- Idempotency: Re-running `startup.sh` should not reinstall unnecessarily and must leave a working environment.
- OS Support: macOS and Linux shells (`bash`/`zsh`).

## Workspace Scope
- Root path: repository root.
- New structure to be created:
  - `backend/` (Flask app, `pyproject.toml`, `.venv` managed by `uv`)
  - `frontend/` (React app scaffolded by Vite with `package.json`)
  - `startup.sh` (idempotent bootstrap + run script)
- Non-goals: Production deployment, containerization, CI/CD, database persistence, authentication, advanced routing.

## Reference Files
- None yet. This PRD governs the initial scaffolding.

## Architecture

### ADR-2: Monorepo Structure, Tooling, and Runtime Versions

**Context and Problem Statement**
We need a simple, reliable developer setup that provisions a Flask backend and a React/Vite frontend in one monorepo, with a single `startup.sh` command using `uv` to prepare backend dependencies and start both services.

**Decision Drivers**
- Minimize onboarding friction (one-click run).
- Fast, reproducible Python installs with modern tooling (`uv`).
- Familiar frontend stack (React + Vite) for quick dev cycle.
- Clear separation of concerns via `backend/` and `frontend/` directories.

**Considered Options**
1. Python Flask + React/Vite monorepo with `uv` and `npm`.
2. Python FastAPI + React/Vite with `uv` and `npm`.
3. Single-page app only (no backend) with mock data.

**Decision Outcome**
Chosen option: Flask + React/Vite monorepo with `uv` (backend) and `npm` (frontend).

**Rationale**
- Flask is lightweight and sufficient for a single hello endpoint.
- `uv` provides fast, reproducible Python environments and idempotent installs.
- Vite offers fast dev server and simple scaffolding for React apps.

**Positive Consequences**
- Simple, well-understood stacks with fast iteration.
- Easy to extend to more endpoints/pages later.
- Clear local run story via `startup.sh`.

**Negative Consequences**
- Requires Node.js runtime for frontend.
- `startup.sh` needs to handle missing dependencies robustly.

**Implementation Notes**
- Backend entrypoint: `backend/app.py` (Flask) with route `GET /api/hello` returning `{ "message": "Hello from backend" }`.
- Frontend: React app requests `GET http://localhost:8000/api/hello` and renders `message`.
- CORS: Allow `http://localhost:5173` during development.
- `startup.sh` checks/installs `uv`, creates `.venv` in `backend/`, installs Python deps, installs frontend deps, then runs both.

## Requirements

### REQ-3: Monorepo directory layout
*Status*: NEW  
*Pattern*: Structural  
*Statement*: The repository SHALL contain `backend/`, `frontend/`, and `startup.sh` at the root.  
*Rationale*: Establish clear separation of backend and frontend with a single entrypoint for developers.  
*Fit*: Running `ls` at the root shows `backend/`, `frontend/`, and `startup.sh`.  
*Priority*: Must
### REQ-4: Backend hello endpoint
*Status*: NEW  
*Pattern*: API  
*Statement*: The backend SHALL expose `GET /api/hello` returning JSON `{ "message": "Hello from backend" }`.  
*Rationale*: Provides the content to be displayed by the frontend.  
*Fit*: `curl http://localhost:8000/api/hello` returns HTTP 200 and the expected JSON.  
*Priority*: Must
### REQ-5: Frontend hello page
*Status*: NEW  
*Pattern*: UI  
*Statement*: The frontend SHALL render a page that fetches the backend endpoint and displays the `message` field.  
*Rationale*: Validates end-to-end wiring of frontend and backend.  
*Fit*: Navigating to `http://localhost:5173/` shows the message from the backend after page load.  
*Priority*: Must
### REQ-6: CORS for local development
*Status*: NEW  
*Pattern*: Configuration  
*Statement*: The backend SHALL enable CORS to allow requests from the frontend origin during development.  
*Rationale*: Required for browser-based fetch to backend on a different port.  
*Fit*: Browser fetch from frontend succeeds without CORS errors.  
*Priority*: Must
### REQ-7: Idempotent startup.sh using uv
*Status*: NEW  
*Pattern*: Operations  
*Statement*: A `startup.sh` script at the repo root SHALL be idempotent, install `uv` if missing, set up a Python virtual environment, install backend dependencies, install frontend dependencies, and start both services.  
*Rationale*: One-click experience for new developers.  
*Fit*: Running `./startup.sh` multiple times results in a working environment without duplicate installs; it starts backend on `:8000` and frontend on `:5173`.  
*Priority*: Must
### REQ-8: Node.js runtime handling
*Status*: NEW  
*Pattern*: Operations  
*Statement*: If Node.js 20+ is not installed, `startup.sh` SHALL attempt to install it via `nvm` when available, or provide a clear instruction to install Node.js before proceeding.  
*Rationale*: Frontend requires Node.js; script should be helpful and robust.  
*Fit*: On systems without Node, the script either installs via `nvm` or exits with actionable guidance; on systems with Node 20+ it proceeds without interruption.  
*Priority*: Should
### REQ-9: Clean shutdown and logs
*Status*: NEW  
*Pattern*: Operations  
*Statement*: `startup.sh` SHALL run frontend and backend concurrently with clean shutdown on Ctrl-C and emit URLs for both services.  
*Rationale*: Developer convenience and clarity.  
*Fit*: On start, the script prints service URLs; on Ctrl-C, both processes stop.  
*Priority*: Should

<!-- ReSpecT v0.1.0 -->