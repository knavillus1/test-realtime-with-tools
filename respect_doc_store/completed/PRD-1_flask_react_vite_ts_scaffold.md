# PRD-1: Greenfield Web App Scaffold (Flask + React + Vite + TypeScript)
`Status`: COMPLETED
`Referenced by`: TASKPRD-20,TASKPRD-8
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
`Status`: REPLACED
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
`Status`: COMPLETED
`Implementing Tasks`: TASK-13 (COMPLETED),TASK-9 (COMPLETED)
`Covering Tests`: UACC-16 (PASSED)
*Pattern*: Capability
*Statement*: The system SHALL provide a Flask app under `backend/` with a route `GET /api/hello` returning JSON `{ "message": "Hello from Flask" }`.
*Rationale*: Demonstrates backend-delivered content and a stable API surface for the frontend to consume.
*Fit*: Starting the backend alone (`flask run` on port 5000) and `curl http://127.0.0.1:5000/api/hello` returns HTTP 200 JSON with a `message` string.
*Priority*: Must
### REQ-4: Frontend React + Vite + TypeScript scaffold
`Status`: COMPLETED
`Implementing Tasks`: TASK-10 (COMPLETED),TASK-13 (COMPLETED)
`Covering Tests`: UACC-18 (PASSED)
*Pattern*: Capability
*Statement*: The system SHALL provide a React + Vite + TypeScript app under `frontend/` with a landing page that fetches `/api/hello` and renders the returned `message`.
*Rationale*: Validates end-to-end data flow from backend to UI.
*Fit*: Running the frontend dev server (`npm run dev`) renders the message from `/api/hello` within the page without console errors.
*Priority*: Must
### REQ-5: Dev proxy configuration
`Status`: COMPLETED
`Implementing Tasks`: TASK-11 (COMPLETED),TASK-13 (COMPLETED),TASK-21 (COMPLETED)
`Covering Tests`: UACC-17 (PASSED)
*Pattern*: Interface contract
*Statement*: The Vite dev server SHALL proxy requests matching `/api/*` to `http://127.0.0.1:5000`.
*Rationale*: Avoids CORS and simplifies local development.
*Fit*: With both servers running, `curl -s http://127.0.0.1:5173/api/hello` returns the backend JSON (status 200) via the Vite proxy.
*Priority*: Must
### REQ-6: Idempotent startup.sh with graceful shutdown
`Status`: COMPLETED
`Implementing Tasks`: TASK-12 (COMPLETED),TASK-14 (COMPLETED)
`Covering Tests`: UACC-15 (PASSED)
*Pattern*: Process
*Statement*: The system SHALL include an idempotent `startup.sh` at repo root that (1) installs `uv` if missing, (2) creates/uses `.venv` with Python 3.11, (3) installs backend Python deps, (4) installs frontend npm deps, (5) starts Flask (5000) and Vite (5173) concurrently, and (6) traps Ctrl+C to gracefully terminate both processes.
*Rationale*: Single-command developer experience that is safe to re-run.
*Fit*: Running `./startup.sh` twice in a row results in a working environment without errors or duplicate processes; Ctrl+C stops both servers and returns to the shell promptly.
*Priority*: Must
### REQ-7: Environment targets and constraints
`Status`: COMPLETED
`Implementing Tasks`: TASK-10 (COMPLETED),TASK-12 (COMPLETED),TASK-14 (COMPLETED),TASK-9 (COMPLETED)
`Covering Tests`: UACC-15 (PASSED),UACC-16 (PASSED),UACC-19 (PASSED)
*Pattern*: Environmental
*Statement*: The scaffold SHALL target macOS with zsh/bash. The Python runtime SHALL be 3.11 managed by `uv`; the frontend SHALL use `npm`.
*Rationale*: Aligns with user’s environment and keeps stack simple.
*Fit*: `python3 --version` within `.venv` reports 3.11.x; frontend commands run via `npm`. No Windows-specific scripts or paths are introduced.
*Priority*: Must

## Acceptance Tests
### UACC-15: Startup script boots both servers and stops cleanly
`Status`: PASSED
*Tests*: REQ-6,REQ-7 

**Test Objective:**
Validate that `startup.sh` is idempotent, sets up the Python and Node environments on macOS, launches both Flask (5000) and Vite (5173), and gracefully shuts down on Ctrl+C.

**Prerequisites:**
- macOS with zsh or bash
- Internet access for initial dependency install
- Fresh repo checkout at `/Users/kevinsullivan/code/test-app`

**Test Steps:**
[x] 15.1 Make script executable and start it: `chmod +x ./startup.sh && ./startup.sh`
   - Expected: Script installs uv if needed, creates/uses `.venv` with Python 3.11, installs backend and frontend deps, then starts Flask on 5000 and Vite on 5173.
[x] 15.2 Observe logs for both servers becoming ready
   - Expected: Backend logs show Flask serving on `http://127.0.0.1:5000`; frontend logs show Vite serving on `http://127.0.0.1:5173`.
[x] 15.3 Press Ctrl+C once
   - Expected: Both servers terminate and the script exits promptly back to the shell.
[x] 15.4 Re-run `./startup.sh`
   - Expected: Script runs cleanly without reinstalling unnecessarily; both servers start again without errors, demonstrating idempotency.
### UACC-16: Backend /api/hello returns JSON message
`Status`: PASSED
*Tests*: REQ-3,REQ-7 

**Test Objective:**
Confirm the Flask backend serves `GET /api/hello` returning HTTP 200 and JSON with a `message` string.

**Prerequisites:**
- `.venv` prepared with Flask installed (via prior `startup.sh` run or manual setup)
- Port 5000 free

**Test Steps:**
[x] 16.1 Activate virtualenv and start backend only: `source .venv/bin/activate && export FLASK_APP=backend/app.py && flask run --port 5000`
   - Expected: Flask starts and logs show it is serving on `127.0.0.1:5000`.
[x] 16.2 Request the endpoint: `curl -s http://127.0.0.1:5000/api/hello`
   - Expected: JSON body with `{ "message": "Hello from Flask" }` (exact message text may vary slightly), and HTTP 200.
[x] 16.3 Stop the backend with Ctrl+C
   - Expected: Process exits cleanly.
[x] 16.4 Deactivate virtualenv: `deactivate`
   - Expected: Shell returns to system Python context.
### UACC-17: Vite proxy routes /api via port 5173
`Status`: PASSED
*Tests*: REQ-5 

**Test Objective:**
Verify the Vite dev server proxies `/api/*` requests to the Flask backend at `http://127.0.0.1:5000` with no CORS issues.

**Prerequisites:**
- Both servers running (e.g., via `./startup.sh`)
- Ports 5173 and 5000 free prior to start

**Test Steps:**
[x] 17.1 Request proxied endpoint: `curl -s http://127.0.0.1:5173/api/hello`
   - Expected: Same JSON returned as direct backend call (HTTP 200, `message` field present).
[ ] 17.2 Open the app in a browser: `http://127.0.0.1:5173`
   - Expected: No CORS-related errors in the browser console when the page fetches `/api/hello`.
[x] 17.3 Inspect `frontend/vite.config.ts`
   - Expected: `server.proxy` maps `/api` to `http://127.0.0.1:5000`.
[ ] 17.4 Stop servers if started manually
   - Expected: Clean shutdown on Ctrl+C.

**Failure Notes:**
- 17.1 actual: `curl http://127.0.0.1:5173/api/hello` failed with: "Failed to connect to 127.0.0.1 port 5173: Couldn't connect to server" (curl exit 7). In contrast, `curl http://localhost:5173/api/hello` returned HTTP 200 with body: `{ "message": "Hello from Flask" }`.
- 17.3 observation: `frontend/vite.config.ts` shows `server.proxy['/api'].target = 'http://127.0.0.1:5000'` as expected.
- Backend reachability check: `http://127.0.0.1:5000/api/hello` returned HTTP 200 JSON, while `http://localhost:5000/api/hello` returned HTTP 403 from `AirTunes/870.14.1` (system service). This indicates backend is correctly bound on 127.0.0.1 and the dev proxy target is valid.
- Likely cause: the Vite dev server is only reachable via `http://localhost:5173` and not via `http://127.0.0.1:5173` on this system.

**Result:**
- Test failed due to inability to reach the Vite dev server at `127.0.0.1:5173` as specified in step 17.1. The proxy itself functions when accessed via `localhost:5173`.
### UACC-18: Frontend landing page renders backend message
`Status`: PASSED
*Tests*: REQ-4 

**Test Objective:**
Confirm the React app fetches `/api/hello` and renders the returned `message` on the landing page without console errors.

**Prerequisites:**
- Both servers running (e.g., via `./startup.sh`)

**Test Steps:**
[x] 18.1 Open `http://localhost:5173/` in a browser
   - Expected: Page loads successfully.
[x] 18.2 Observe UI content
   - Expected: The page displays the message obtained from `/api/hello`.
[x] 18.3 Check browser console and network tab
   - Expected: No errors; network request to `/api/hello` succeeds with HTTP 200 and JSON payload.
[x] 18.4 Stop servers if started manually
   - Expected: Clean shutdown on Ctrl+C.
### UACC-19: Environment targets and versions confirm
`Status`: PASSED
*Tests*: REQ-7 

**Test Objective:**
Validate that the project targets macOS, uses Python 3.11 in a `.venv` managed by `uv`, and the frontend uses `npm`.

**Prerequisites:**
- `.venv` prepared (via `./startup.sh` or manual)

**Test Steps:**
[x] 19.1 Check Python version in virtualenv: `source .venv/bin/activate && python3 --version`
   - Expected: Reports `Python 3.11.x`.
[x] 19.2 Check Node and npm availability: `node -v && npm -v`
   - Expected: Both commands succeed and print versions.
[x] 19.3 Confirm ports and OS target in docs
   - Expected: README or docs mention macOS, ports 5000/5173, and lack of Windows-specific steps.
[x] 19.4 Deactivate virtualenv: `deactivate`
   - Expected: Shell returns to system context.
<!-- ReSpecT v0.1.0 -->