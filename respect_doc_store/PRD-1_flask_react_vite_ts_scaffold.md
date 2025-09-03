# PRD-1: Greenfield Web App Scaffold (Flask + React + Vite + TypeScript)
`Status`: ACTIVE
`Referenced by`: TASKPRD-8
## Overview
Establish a minimal yet complete greenfield web application scaffold at the workspace root that includes a Flask backend and a React + Vite + TypeScript frontend. Provide a “Hello World” landing page whose content is delivered from the backend via a simple JSON API. Include an idempotent `startup.sh` script for macOS that bootstraps the Python environment using `uv`, installs dependencies, and launches both backend and frontend dev servers with graceful shutdown.

## Technical Considerations
- Python 3.11 with `uv` for package and virtual environment management; virtualenv located at `.venv/` in repo root.
- Flask minimal app with debug reloader; dev port `5000`.
- React 18 + Vite + TypeScript; dev port `5173`.
- Vite devServer proxy routes `"/api"` to Flask (`http://127.0.0.1:5000`) to avoid CORS in development.
- Package manager: `npm` for the frontend.
- Script `startup.sh` installs `uv` if missing, prepares `.venv`, installs backend deps, installs frontend deps, starts both servers, and traps Ctrl+C to terminate both processes cleanly. Script is idempotent and safe to re-run.
- Target OS: macOS (zsh/bash shells). Windows support is out of scope.

## Workspace Scope
- Project root: `/Users/kevinsullivan/code/test-app`.
- Add top-level directories: `backend/` (Flask app), `frontend/` (React + Vite + TS app).
- Add top-level script: `startup.sh` (executable).
- Out of scope: containerization, CI/CD, databases, user auth, production builds/deployment.

## Reference Files

## Architecture

### ADR-2: Development Integration and Orchestration

**Context and Problem Statement**
We need a simple, reliable developer experience that runs a Flask backend and a Vite-powered React frontend concurrently, enabling the frontend to consume API routes without CORS complexity during development. The solution should be easy to bootstrap on macOS and idempotent.

**Decision Drivers**
- Minimize developer setup friction; single `startup.sh` entrypoint
- Avoid CORS complexity during development
- Keep moving parts simple and standard (no heavyweight process managers)
- Idempotent bootstrap using `uv` for Python 3.11

**Considered Options**
1. Vite devServer proxy `"/api"` to Flask at `http://127.0.0.1:5000` (no CORS)
2. Enable CORS in Flask and point the frontend directly to `http://127.0.0.1:5000`
3. Serve frontend through Flask in development via a reverse proxy or static handler

**Decision Outcome**
Chosen option: Vite devServer proxy to Flask (`/api` → `http://127.0.0.1:5000`).

**Rationale**
The Vite proxy offers the simplest developer experience by avoiding CORS headers and keeping the frontend and backend dev servers decoupled. It retains hot reloading and clear separation of concerns with minimal configuration.

**Positive Consequences**
- No CORS headers or browser warnings in development
- Clear separation of backend and frontend dev workflows
- Minimal configuration and strong DX with hot reload

**Negative Consequences**
- Proxy is development-only; production integration must be addressed later
- Requires maintaining two dev processes

**Implementation Notes**
- Configure `frontend/vite.config.ts` `server.proxy` to forward `"/api"` to `http://127.0.0.1:5000`.
- Keep Flask mounted at `/api` with a demo route `/api/hello` that returns `{ "message": "Hello from Flask" }`.
- Use `startup.sh` to run both dev servers and trap SIGINT to terminate them gracefully.

## Requirements

### REQ-3: Backend Flask skeleton and /api/hello
`Status`: NEW
`Implementing Tasks`: TASK-13 (NEW),TASK-9 (NEW)
*Pattern*: Capability
*Statement*: The system SHALL provide a Flask app under `backend/` with a route `GET /api/hello` returning JSON `{ "message": "Hello from Flask" }`.
*Rationale*: Demonstrates backend-delivered content and a stable API surface for the frontend to consume.
*Fit*: Starting the backend alone (`flask run` on port 5000) and `curl http://127.0.0.1:5000/api/hello` returns HTTP 200 JSON with a `message` string.
*Priority*: Must
### REQ-4: Frontend React + Vite + TypeScript scaffold
`Status`: NEW
`Implementing Tasks`: TASK-10 (NEW),TASK-13 (NEW)
*Pattern*: Capability
*Statement*: The system SHALL provide a React + Vite + TypeScript app under `frontend/` with a landing page that fetches `/api/hello` and renders the returned `message`.
*Rationale*: Validates end-to-end data flow from backend to UI.
*Fit*: Running the frontend dev server (`npm run dev`) renders the message from `/api/hello` within the page without console errors.
*Priority*: Must
### REQ-5: Dev proxy configuration
`Status`: NEW
`Implementing Tasks`: TASK-11 (NEW),TASK-13 (NEW)
*Pattern*: Interface contract
*Statement*: The Vite dev server SHALL proxy requests matching `/api/*` to `http://127.0.0.1:5000`.
*Rationale*: Avoids CORS and simplifies local development.
*Fit*: With both servers running, `curl -s http://127.0.0.1:5173/api/hello` returns the backend JSON (status 200) via the Vite proxy.
*Priority*: Must
### REQ-6: Idempotent startup.sh with graceful shutdown
`Status`: NEW
`Implementing Tasks`: TASK-12 (NEW),TASK-14 (NEW)
*Pattern*: Process
*Statement*: The system SHALL include an idempotent `startup.sh` at repo root that (1) installs `uv` if missing, (2) creates/uses `.venv` with Python 3.11, (3) installs backend Python deps, (4) installs frontend npm deps, (5) starts Flask (5000) and Vite (5173) concurrently, and (6) traps Ctrl+C to gracefully terminate both processes.
*Rationale*: Single-command developer experience that is safe to re-run.
*Fit*: Running `./startup.sh` twice in a row results in a working environment without errors or duplicate processes; Ctrl+C stops both servers and returns to the shell promptly.
*Priority*: Must
### REQ-7: Environment targets and constraints
`Status`: NEW
`Implementing Tasks`: TASK-10 (NEW),TASK-12 (NEW),TASK-14 (NEW),TASK-9 (NEW)
*Pattern*: Environmental
*Statement*: The scaffold SHALL target macOS with zsh/bash. The Python runtime SHALL be 3.11 managed by `uv`; the frontend SHALL use `npm`.
*Rationale*: Aligns with user’s environment and keeps stack simple.
*Fit*: `python3 --version` within `.venv` reports 3.11.x; frontend commands run via `npm`. No Windows-specific scripts or paths are introduced.
*Priority*: Must

<!-- ReSpecT v0.1.0 -->