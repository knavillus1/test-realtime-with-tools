# PRD-1: Greenfield Monorepo: Flask + React (Vite) with unified startup
Status: COMPLETED
Referenced by: TASKPRD-13

## Overview
Requirements for a greenfield web app monorepo that includes a Flask backend, a React frontend built with Vite, and a single `startup.sh` script to handle environment setup, dependency installation, and running both services for local development. The backend must expose a simple Hello World API, and the frontend must fetch and display its response.

## Technical Considerations
List technical choices here like langauge, frameworks etc...
- Python 3.11+, Flask for a minimal API.
- Node.js 20.x, React 18 with Vite (JavaScript).
- POSIX shell for orchestration (`bash`/`sh`) on macOS/Linux.
- Vite dev server proxy to the Flask API to avoid CORS in development.
- Default ports: Flask on 5001, Vite on 5173; overridable via environment variables.

## Workspace Scope
Declare the scope of the work with root path and other descriptive language
- PROJECT_ROOT: `/Users/kevinsullivan/code/test-app`
- Monorepo layout under PROJECT_ROOT:
  - `backend/` (Flask app, virtualenv in `backend/.venv`)
  - `frontend/` (Vite + React app)
  - `scripts/startup.sh` (one-command local dev setup and run)

## Reference Files
List all relavant background and guidance documentation here with paths and descriptions
- `AGENTS.md`: Repo agent guidance and conventions.
- This conversation: User intent for monorepo (Flask + React/Vite) and unified startup.

## Architecture

### ADR-2: Monorepo structure and dev proxy

**Context and Problem Statement**
We need a simple, developer-friendly monorepo structure and a clean way for the frontend to call the backend during development without CORS friction.

**Decision Drivers**
- Fast local developer onboarding (one command to start).
- Clear separation of concerns (frontend vs backend).
- Avoid CORS complexity in development.
- Minimal mandatory tooling; easy to extend later.

**Considered Options**
1. Single Flask server serves API and built frontend (one process).
2. Two dev servers (Vite + Flask) with Vite proxy to backend.
3. Docker Compose orchestrating both services.

**Decision Outcome**
Chosen option: Two dev servers with Vite proxy to the Flask backend.

**Rationale**
This keeps frontend HMR fast and independent while avoiding CORS via Vite’s dev proxy. It is simpler than Docker for day-one and clearer than coupling SPA build concerns into Flask.

**Positive Consequences**
- Faster frontend iteration with Vite HMR.
- Clear boundaries between frontend and backend.
- No CORS setup needed in development.

**Negative Consequences**
- Two processes to manage in development.
- Additional proxy configuration in Vite.

**Implementation Notes**
- Place code in `frontend/` and `backend/` directories.
- Configure Vite `server.proxy` to forward `/api` to `http://localhost:5001`.

### ADR-3: Startup orchestration approach

**Context and Problem Statement**
We need a single entrypoint to set up Python and Node environments, install dependencies, and start both servers reliably for macOS/Linux developers.

**Decision Drivers**
- One-command onboarding experience.
- Minimal prerequisites and portability.
- Clear logs and graceful shutdown.

**Considered Options**
1. POSIX shell script (`startup.sh`).
2. Python orchestration script.
3. Makefile with phony targets.
4. Docker Compose.

**Decision Outcome**
Chosen option: POSIX shell script.

**Rationale**
POSIX shell is ubiquitous on macOS/Linux, has zero additional runtime deps, and is well-suited to simple environment checks and process orchestration.

**Positive Consequences**
- No new tooling required.
- Easy to read and modify.

**Negative Consequences**
- Windows requires WSL or manual steps.
- Complex logic is harder to maintain in shell vs higher-level languages.

**Implementation Notes**
- Detect `python3`, `pip`, `node`, and `npm`; fail early with guidance if missing.
- Create/activate `backend/.venv`, install `backend/requirements.txt` if needed.
- Run `npm ci` (or `npm install`) in `frontend/` if `node_modules` absent or lockfile changed.
- Start Flask on `${APP_BACKEND_PORT:-5001}` and Vite on `${APP_FRONTEND_PORT:-5173}`.
- Use shell traps to terminate both child processes on exit.

## Requirements

### REQ-6: Monorepo skeleton
*Status*: COMPLETED  
*Pattern*: State-driven  
*Statement*: GIVEN a clean workspace, THEN the system SHALL provide a monorepo layout with `backend/`, `frontend/`, and `scripts/` directories.  
*Rationale*: Establishes clear separation and a standard project structure.  
*Fit*: Directories exist at repository root with placeholder README or initial files as applicable.  
*Priority*: Must  
*Implementing Task*: TASK-14 (COMPLETED)
### REQ-7: Backend Hello World endpoint
*Status*: COMPLETED  
*Pattern*: Event-driven  
*Statement*: WHEN a GET request is made to `/api/hello`, THEN the backend SHALL return JSON `{ "message": "Hello, World!" }` with HTTP 200.  
*Rationale*: Provides a minimal, testable API and backend bootstrapping.  
*Fit*: Curl `http://localhost:5001/api/hello` returns `{"message":"Hello, World!"}`.  
*Priority*: Must  
*Implementing Task*: TASK-15 (COMPLETED)
### REQ-8: Unified startup script
*Status*: COMPLETED  
*Pattern*: Event-driven  
*Statement*: WHEN a developer runs `scripts/startup.sh`, THEN the system SHALL verify prerequisites, set up environments, install dependencies, and start both backend and frontend concurrently.  
*Rationale*: Simplifies onboarding and daily development workflows.  
*Fit*: Single command starts both servers; console shows both URLs and logs; exits cleanly with Ctrl+C.  
*Priority*: Must  
*Implementing Task*: TASK-18 (COMPLETED)
### REQ-9: Vite dev proxy configuration
*Status*: COMPLETED  
*Pattern*: State-driven  
*Statement*: WHILE running in development, the Vite dev server SHALL proxy requests starting with `/api` to the Flask backend.  
*Rationale*: Avoids CORS configuration and keeps frontend code simple.  
*Fit*: Requests from the browser to `/api/hello` succeed via Vite on port 5173.  
*Priority*: Must  
*Implementing Task*: TASK-17 (COMPLETED)
### REQ-10: Configurable ports via environment
*Status*: COMPLETED  
*Pattern*: Parameterized  
*Statement*: The system SHALL allow overriding the backend and frontend ports via `APP_BACKEND_PORT` and `APP_FRONTEND_PORT`.  
*Rationale*: Prevents port collisions on developer machines.  
*Fit*: Setting env vars before running `startup.sh` changes bind ports; defaults remain 5001 and 5173.  
*Priority*: Should  
*Implementing Tasks*: TASK-15 (COMPLETED), TASK-17 (COMPLETED), TASK-18 (COMPLETED), TASK-19 (COMPLETED)
### REQ-11: Frontend Hello World display
*Status*: COMPLETED  
*Pattern*: Event-driven  
*Statement*: WHEN the frontend loads, THEN it SHALL fetch `/api/hello` and render the `message` value in the page.  
*Rationale*: Demonstrates end-to-end connectivity and data flow.  
*Fit*: Visiting `http://localhost:5173` displays `Hello, World!` sourced from the backend.  
*Priority*: Must  
*Implementing Task*: TASK-16 (COMPLETED)
### REQ-12: Idempotent dependency installation
*Status*: COMPLETED  
*Pattern*: Guarded action  
*Statement*: The startup script SHALL avoid redundant installs when dependencies are already satisfied.  
*Rationale*: Saves time and reduces friction on repeated runs.  
*Fit*: Re-running `startup.sh` without changes skips Python and Node installation steps.  
*Priority*: Should  
*Implementing Tasks*: TASK-18 (COMPLETED), TASK-19 (COMPLETED)
### REQ-4: Cross-platform expectations
*Status*: COMPLETED  
*Pattern*: Constraint  
*Statement*: The system SHALL support macOS and Linux; Windows developers MAY use WSL.  
*Rationale*: Focus on primary dev environments while acknowledging Windows via WSL.  
*Fit*: Documentation in `scripts/startup.sh` header notes OS expectations and WSL guidance.  
*Priority*: Should  
*Implementing Task*: TASK-19 (COMPLETED)
### REQ-5: Graceful shutdown
*Status*: COMPLETED  
*Pattern*: Event-driven  
*Statement*: WHEN the user terminates the startup script (e.g., Ctrl+C), THEN both the Flask and Vite processes SHALL be terminated.  
*Rationale*: Avoid orphaned processes and port conflicts.  
*Fit*: Sending SIGINT stops both servers and returns to the shell prompt; ports are freed.  
*Priority*: Must  
*Implementing Task*: TASK-18 (COMPLETED)

## Acceptance Tests
### UACC-22: Startup script, idempotent installs, graceful shutdown
*Status*: PASSED  
*Tests*: REQ-8,REQ-12,REQ-5,REQ-10 

**Test Objective:**
Validate unified startup performs prerequisite checks, installs deps idempotently, starts backend and frontend, supports port overrides, and shuts down cleanly.

**Prerequisites:**
- macOS or Linux with Python 3.11+ and Node.js 20.x installed
- Project cloned at /Users/kevinsullivan/code/test-app
- Terminal at project root

**Test Steps:**
[x] 22.1 Run `scripts/startup.sh`
   - Expected: Backend starts on 5001 and frontend on 5173; URLs shown.
[x] 22.2 Press Ctrl+C in the same terminal
   - Expected: Both processes terminate; ports are freed; script exits.
[x] 22.3 Run `scripts/startup.sh` again without code changes
   - Expected: Dependency steps are skipped; services start quickly (idempotent).
[x] 22.4 Set env vars and run: `APP_BACKEND_PORT=6001 APP_FRONTEND_PORT=6173 scripts/startup.sh`
   - Expected: Backend binds 6001 and frontend 6173; logs reflect overridden ports.
### UACC-23: Monorepo layout, backend and frontend present
*Status*: PASSED  
*Tests*: REQ-6 

**Test Objective:**
Confirm monorepo skeleton exists with backend/, frontend/, and scripts/ directories.

**Prerequisites:**
- Project cloned at /Users/kevinsullivan/code/test-app

**Test Steps:**
[x] 23.1 From project root, run `ls`
   - Expected: Directories `backend/`, `frontend/`, and `scripts/` are present.
[x] 23.2 Open `.gitignore`
   - Expected: Contains entries for `backend/.venv/`, `frontend/node_modules/`, common build artifacts.
[x] 23.3 Inspect `scripts/` contents
   - Expected: `startup.sh` exists and is executable.
### SACC-20: Hello API, JSON response
*Status*: PASSED  
*Tests*: REQ-7 

**Test Objective:**
Verify backend `GET /api/hello` returns JSON `{ "message": "Hello, World!" }` with HTTP 200.

**Prerequisites:**
- Unified startup is running (see UACC for startup), backend available on `http://localhost:5001`

**Test Steps:**
[x] 20.1 Run: `curl -sSf http://localhost:5001/api/hello`
   - Expected: Exact JSON `{"message":"Hello, World!"}`
[x] 20.2 Run: `curl -i http://localhost:5001/api/hello | head -n1`
   - Expected: Status line contains `200`.
### SACC-21: Vite proxy, frontend port routing
*Status*: PASSED  
*Tests*: REQ-9,REQ-10 

**Test Objective:**
Confirm Vite dev server proxies `/api` requests to the backend and respects configurable ports.

**Prerequisites:**
- Unified startup is running with default ports (5173 frontend, 5001 backend)

**Test Steps:**
[x] 21.1 Run: `curl -sSf http://localhost:5173/api/hello`
   - Expected: JSON `{"message":"Hello, World!"}` via Vite proxy.
[x] 21.2 Restart with `APP_FRONTEND_PORT=6173 scripts/startup.sh` (human step)
   - Expected: Frontend dev server listens on 6173.
[x] 21.3 Run: `curl -sSf http://localhost:6173/api/hello`
   - Expected: Same JSON served through Vite proxy on new port.
### UACC-24: Frontend display, Hello, World!
*Status*: PASSED  
*Tests*: REQ-11 

**Test Objective:**
Validate the frontend fetches `/api/hello` and renders the message to the page.

**Prerequisites:**
- Unified startup is running with frontend dev server active

**Test Steps:**
[x] 24.1 Open a browser to `http://localhost:5173`
   - Expected: Page renders text `Hello, World!` sourced from backend API.
[x] 24.2 Open DevTools Network tab and refresh
   - Expected: Request to `/api/hello` succeeds (200) with expected JSON payload.
### UACC-25: Cross-platform docs, macOS/Linux, WSL notes
*Status*: PASSED  
*Tests*: REQ-4 

**Test Objective:**
Confirm documentation states OS support expectations and WSL notes.

**Prerequisites:**
- None beyond repository access

**Test Steps:**
[x] 25.1 Open `scripts/startup.sh` and read the header comments
   - Expected: Mentions macOS/Linux support and Windows via WSL guidance.
[x] 25.2 Open project README
   - Expected: Quick start includes prerequisites, run instructions, expected URLs, WSL notes.
<!-- ReSpecT v0.1.0 -->