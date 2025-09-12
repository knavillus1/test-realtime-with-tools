# PRD-30: Realtime Voice Demo (WebRTC + Agents SDK)
`Status`: COMPLETED
`Referenced by`: TASKPRD-45
## Overview
Implement a minimal browser-based realtime voice demo integrated into the existing Flask + React/Vite/TS sandbox app. The demo provides a frontend route that, on user action, connects the browser microphone via WebRTC to OpenAI’s Realtime API using the latest TypeScript Agents SDK. The backend issues short‑lived ephemeral tokens and exposes no persistent storage. The UI is intentionally minimal: Start (request mic + connect), Mute (toggle local mic), and Stop (end session). Target latest Chrome and Safari.

## Technical Considerations
- Language/Frameworks: Python 3.11+ (Flask), TypeScript 5+ (React + Vite)
- Realtime model: Configurable via env (e.g., `gpt-4o-realtime-preview-2024-12-17`); default provided server-side
- SDK: Latest OpenAI TypeScript Agents SDK; pinned to latest stable minor
- WebRTC: Browser → OpenAI Realtime; local audio track to model, remote audio track playback in page
- Ephemeral tokens: Backend-only knowledge of `OPENAI_API_KEY`; issue short‑lived tokens per request
- Security: Basic origin check and lightweight rate limiting on token endpoint (MVP level)
- Browser support: Latest Chrome and Safari; audio start must be user‑gesture initiated (Start button)
- No persistence: No server DB; no recordings stored

## Workspace Scope
- Root: Repository root (existing project)
- Backend: Add modules under `backend/routes/` and `backend/services/`; register blueprint in existing Flask app
- Frontend: Add route, service, and small UI component(s) under `frontend/src/`
- Scripts: Add `run_tests.sh`; update `startup.sh` if needed to surface env and install deps

## Reference Files
- `respect_doc_store/guidance/prd-instructions.md`: High-level feature guidance
- `respect_doc_store/guidance/openai_realtime.md`: Realtime API guidance and examples
- `respect_doc_store/guidance/typescript-agents-mpc.md`: TypeScript Agents SDK guidance and examples

## Architecture

### ADR-31: Direct WebRTC browser connection using Agents SDK
`Status`: REPLACED
**Context and Problem Statement**
We need a low-latency, browser-native audio path between the user’s mic and the OpenAI Realtime model for duplex audio without server proxying.

**Decision Drivers**
- Minimal latency and complexity
- Cross‑browser feasibility (Chrome, Safari)
- Minimal code to achieve MVP

**Considered Options**
1) Direct browser WebRTC to OpenAI Realtime using TypeScript Agents SDK  
2) Server WebSocket proxy handling audio  
3) Pure HTTP polling/streams (not suitable for duplex audio)

**Decision Outcome**
Choose (1) Direct WebRTC via Agents SDK with ephemeral tokens.

**Rationale**
- Lowest latency, less backend complexity, aligns with official guidance
- Better maintenance surface for MVP; server only issues tokens

**Positive Consequences**
- Simple backend; most complexity handled by SDK
- Good UX with duplex audio

**Negative Consequences**
- Requires careful handling of permissions and user gesture to start audio
- Some browser differences (Safari autoplay/audio policies)

**Implementation Notes**
- Use a Start button to request `getUserMedia` and initiate session
- Play remote track via an `HTMLAudioElement`
### ADR-32: Ephemeral token issuance via Flask endpoint
`Status`: REPLACED
**Context and Problem Statement**
The client must never receive a long‑lived API key. We need a minimal secure token issuance path.

**Decision Drivers**
- Security of API key
- Simplicity and testability
- Compatibility with browser‑initiated sessions

**Considered Options**
1) Flask endpoint returns short‑lived ephemeral token (server reads `OPENAI_API_KEY`)  
2) Serve the long‑lived API key to client (unacceptable)  
3) Reverse proxy with signed cookies (overkill for MVP)

**Decision Outcome**
Choose (1) Ephemeral token endpoint at `/api/realtime/token`.

**Rationale**
- Follows best practice and guidance; least risk for MVP

**Positive Consequences**
- Key isolation server‑side; easy to rotate keys

**Negative Consequences**
- Requires small amount of server code and basic rate limiting

**Implementation Notes**
- Organize as `backend/services/openai_tokens.py` + `backend/routes/realtime.py`
- TTL ~1 minute; return JSON payload compatible with Agents SDK

## Requirements
### REQ-38: Backend token endpoint `/api/realtime/token`
`Status`: COMPLETED
`Implementing Tasks`: TASK-46 (COMPLETED)
`Covering Tests`: UACC-52 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN the frontend requests a token at `/api/realtime/token`, THEN the backend SHALL return a short‑lived ephemeral token for OpenAI Realtime (JSON 200) derived from `OPENAI_API_KEY` without exposing the key.  
*Rationale*: Secure client connection to Realtime API.  
*Fit*: `GET /api/realtime/token` returns JSON with token and expiry; works from browser via Vite proxy; includes simple origin check and basic rate limiting.  
*Priority*: Must
### REQ-39: Frontend route `/realtime-voice`
`Status`: COMPLETED
`Implementing Tasks`: TASK-47 (COMPLETED)
`Covering Tests`: UACC-53 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN navigating to `/realtime-voice`, THEN the app SHALL render a minimal page with Start, Mute, and Stop controls and use the latest TypeScript Agents SDK to manage a WebRTC session to OpenAI Realtime.  
*Rationale*: Provide a discoverable demo route and minimal UX.  
*Fit*: Visiting `/realtime-voice` shows the controls; Start triggers mic permission and connects; Mute toggles local audio track; Stop ends the session and releases resources.  
*Priority*: Must
### REQ-40: Audio send/receive over WebRTC
`Status`: COMPLETED
`Implementing Tasks`: TASK-47 (COMPLETED)
`Covering Tests`: UACC-53 (PASSED)
*Pattern*: State-driven  
*Statement*: WHILE a session is active, THEN the client SHALL send the local mic track to the model and play the remote audio track from the model in the page.  
*Rationale*: Demonstrate duplex audio with minimal UI.  
*Fit*: Remote audio becomes audible after Start; Mute silences the local track; Stop halts audio and tears down connection.  
*Priority*: Must
### REQ-42: Backend module structure
`Status`: COMPLETED
`Implementing Tasks`: TASK-46 (COMPLETED)
`Covering Tests`: UACC-52 (PASSED)
*Pattern*: State-driven  
*Statement*: WHEN implementing backend logic, THEN the code SHALL be organized under `backend/routes/realtime.py` (blueprint) and `backend/services/openai_tokens.py` (token issuance).  
*Rationale*: Separation of concerns and testability.  
*Fit*: Flask app registers realtime blueprint; services module encapsulates token generation and validation.  
*Priority*: Should
### REQ-43: Frontend module structure
`Status`: COMPLETED
`Implementing Tasks`: TASK-47 (COMPLETED)
`Covering Tests`: UACC-53 (PASSED)
*Pattern*: State-driven  
*Statement*: WHEN implementing frontend logic, THEN the code SHALL be organized as `src/routes/RealtimeVoice.tsx`, `src/services/realtimeClient.ts`, and small UI component(s) under `src/components/`.  
*Rationale*: Clarity, reuse, and testability.  
*Fit*: Route file renders controls; service encapsulates Agents SDK session lifecycle; components remain light.  
*Priority*: Should
### REQ-44: Environment configuration and `.env.example`
`Status`: COMPLETED
`Implementing Tasks`: TASK-46 (COMPLETED),TASK-48 (COMPLETED)
`Covering Tests`: UACC-52 (PASSED),UACC-56 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN preparing the backend, THEN a `.env.example` SHALL be added at repository/backend root including `OPENAI_API_KEY` and optional `OPENAI_REALTIME_MODEL` and `OPENAI_API_BASE`.  
*Rationale*: Fast setup and consistent configuration.  
*Fit*: Copying `.env.example` to `.env` and setting `OPENAI_API_KEY` enables token issuance.  
*Priority*: Must
### REQ-33: Dependency updates
`Status`: COMPLETED
`Implementing Tasks`: TASK-48 (COMPLETED)
`Covering Tests`: UACC-56 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN installing dependencies, THEN the backend SHALL include packages to call OpenAI and load env (e.g., `openai`, `python-dotenv`, optional `flask-cors`), and the frontend SHALL include the latest OpenAI TypeScript Agents SDK plus test tooling.  
*Rationale*: Ensure required capabilities on both sides.  
*Fit*: `requirements.txt` or `pyproject` updated; `package.json` includes SDK and test deps.  
*Priority*: Must
### REQ-34: Update `startup.sh` as needed
`Status`: COMPLETED
`Implementing Tasks`: TASK-49 (COMPLETED)
`Covering Tests`: UACC-54 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN running `./startup.sh`, THEN the script SHALL continue to start backend and frontend; if needed, export env and ensure deps are installed for the new demo.  
*Rationale*: Maintain single entry point for developers.  
*Fit*: Re-running `./startup.sh` after changes brings up both servers with the new route available.  
*Priority*: Should
### REQ-35: Unit tests and `run_tests.sh`
`Status`: COMPLETED
`Implementing Tasks`: TASK-50 (COMPLETED)
`Covering Tests`: UACC-54 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN running tests, THEN backend unit tests SHALL cover token issuance logic and basic guards, and frontend unit tests SHALL cover session lifecycle wiring; a `run_tests.sh` script SHALL orchestrate both.  
*Rationale*: Baseline quality and verifiability.  
*Fit*: `pytest` runs backend tests; `vitest` runs frontend tests; `./run_tests.sh` exits 0 when both pass.  
*Priority*: Must
### REQ-36: Cross‑browser behavior (Chrome, Safari)
`Status`: COMPLETED
`Implementing Tasks`: TASK-47 (COMPLETED),TASK-51 (COMPLETED)
`Covering Tests`: UACC-53 (PASSED),UACC-55 (PASSED)
*Pattern*: State-driven  
*Statement*: WHILE using supported browsers, THEN the demo SHALL work on latest Chrome and Safari, with user‑gesture Start enabling mic and audio playback per browser policies.  
*Rationale*: MVP usability across major browsers.  
*Fit*: Manual verification shows working audio send/receive in both browsers; Start is required to begin audio.  
*Priority*: Must
### REQ-37: Minimal documentation
`Status`: COMPLETED
`Implementing Tasks`: TASK-51 (COMPLETED)
`Covering Tests`: UACC-55 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN documenting the feature, THEN the README SHALL include quickstart instructions for `/realtime-voice`, required env vars, and notes on Chrome/Safari behavior.  
*Rationale*: Developer onboarding.  
*Fit*: README mentions route, token endpoint, env, and Start/Mute/Stop UX.  
*Priority*: Should

## Acceptance Tests
### UACC-52: Backend token endpoint issues ephemeral token
`Status`: PASSED
*Tests*: REQ-38,REQ-42,REQ-44

**Test Objective:**
Validate that the backend issues a short‑lived ephemeral token at `/api/realtime/token`, enforces origin allowlist, and does not expose any long‑lived API key.

**Prerequisites:**
- Python 3.11+ available locally
- `backend/.env` configured with `OPENAI_API_KEY` (copied from `.env.example`)
- Backend server running (e.g., via `./startup.sh` or `BACKEND_PORT=5001 python backend/app.py`)
- Your request Origin is included in `ALLOWED_ORIGINS` (e.g., `http://localhost:5173`)
- `curl` installed
- Note: Backend default port is `5001` (see `startup.sh` and `backend/app.py`).

**Test Steps:**
[x] 52.1 Request token with allowed Origin
   - Action: `curl -s -H "Origin: http://localhost:5173" http://localhost:5001/api/realtime/token`
   - Expected: HTTP 200 with JSON payload containing an ephemeral token and expiry (e.g., `token` or `client_secret`, plus `expires_at`/TTL). No string that looks like a long‑lived key (e.g., starts with `sk-`).
[x] 52.2 Request token with disallowed Origin
   - Action: `curl -s -i -H "Origin: http://evil.local" http://localhost:5001/api/realtime/token`
   - Expected: HTTP 401/403 (or similar), denying access.
[x] 52.3 Confirm short lifetime communicated
   - Action: Inspect JSON fields for expiry/TTL
   - Expected: Token lifetime is short (≈1 minute). Value present and reasonable; long‑lived secrets are not returned.
[x] 52.4 Sanity re‑request under rate limit
   - Action: Make a small number of repeated allowed requests
   - Expected: Responses succeed until basic rate limits are reached; still no long‑lived keys exposed.
### UACC-53: Frontend /realtime-voice connects and plays audio
`Status`: PASSED
*Tests*: REQ-39,REQ-40,REQ-36,REQ-43

**Test Objective:**
Verify the `/realtime-voice` route renders Start/Mute/Stop controls, establishes a WebRTC session to OpenAI Realtime after user gesture, sends the local mic audio, and plays remote audio in Chrome and Safari.

**Prerequisites:**
- Node.js 18+ available locally
- Backend running and issuing tokens (see UACC-52)
- Frontend dev server running (e.g., `npm run dev`) and Vite proxy to `/api` configured
- Functional microphone; latest Chrome and Safari installed

**Test Steps:**
[x] 53.1 Open the route
   - Action: In Chrome, navigate to `http://localhost:5173/realtime-voice`
   - Expected: Page renders Start, Mute, and Stop controls; an audio element is present (hidden or visible).
[x] 53.2 Start session and grant mic
   - Action: Click Start and grant microphone permission
   - Expected: A WebRTC session connects. Speaking into the mic results in audible model audio responses shortly after.
[x] 53.3 Toggle mute
   - Action: Click Mute, speak, then unmute and speak again
   - Expected: While muted, local audio is not sent (no responses). After unmuting, remote audio resumes.
[x] 53.4 Stop session and confirm teardown
   - Action: Click Stop
   - Expected: Session ends; audio stops; subsequent Start initiates a new working session.
[x] 53.5 Repeat in Safari
   - Action: Repeat steps 102.1–102.4 using latest Safari
   - Expected: Same outcomes; user gesture requirement satisfied before audio playback.
### UACC-54: Startup and tests scripts operate
`Status`: PASSED
*Tests*: REQ-34,REQ-35

**Test Objective:**
Validate that the project startup script brings up backend and frontend with the realtime demo available, and that the unified test runner exits successfully when tests pass.

**Prerequisites:**
- Python 3.11+ and Node.js 18+ installed
- Internet access to install dependencies on first run
- `backend/.env` configured with `OPENAI_API_KEY`

**Test Steps:**
[x] 54.1 Start the project
   - Action: From repo root, run `./startup.sh`
   - Expected: Backend and frontend processes start without errors; the app’s home page is reachable; `/realtime-voice` route loads.
[x] 54.2 Verify token endpoint from the app context
   - Action: From browser DevTools Network tab or terminal, request `/api/realtime/token` with allowed Origin
   - Expected: HTTP 200 with ephemeral token JSON (see PROVISIONAL101 expectations).
[x] 54.3 Run unified tests
   - Action: In a separate terminal, run `./run_tests.sh`
   - Expected: Backend `pytest` and frontend `vitest` complete successfully; script exits with code 0.
[x] 54.4 Re-run idempotently
   - Action: Stop servers and re-run `./startup.sh`
   - Expected: Script remains idempotent (no duplicate installs or failures) and the app runs again.
### UACC-55: Documentation and discoverability
`Status`: PASSED
*Tests*: REQ-37,REQ-36

**Test Objective:**
Confirm README includes quickstart for the realtime demo, required environment variables, and Chrome/Safari notes. Confirm the app surface makes the demo discoverable.

**Prerequisites:**
- Repository checked out locally

**Test Steps:**
[x] 55.1 Review README for quickstart
   - Action: Open `README.md`
   - Expected: README mentions `/realtime-voice` route, instructions to configure `OPENAI_API_KEY`, how to start backend/frontend, and notes about user‑gesture audio policies for Chrome/Safari.
[x] 55.2 Confirm discoverability in app
   - Action: Open the app’s landing page
   - Expected: A link or visible navigation points to `/realtime-voice` (or the route is clearly documented in README if link is intentionally omitted).
[x] 55.3 Verify environment documentation
   - Action: Review README and `backend/.env.example`
   - Expected: Variables `OPENAI_API_KEY`, `OPENAI_REALTIME_MODEL`, and optionally `OPENAI_API_BASE` are described and present in the example file.
[x] 55.4 Cross‑browser note present
   - Action: Locate browser support notes
   - Expected: Latest Chrome and Safari are named; user gesture requirement is called out.
### UACC-56: Dependencies and environment configuration present
`Status`: PASSED
*Tests*: REQ-33,REQ-44

**Test Objective:**
Ensure backend and frontend dependencies are updated for the realtime demo and that an example environment file exists with required variables.

**Prerequisites:**
- Repository checked out locally

**Test Steps:**
[x] 56.1 Verify backend dependencies
   - Action: Open `backend/requirements.txt`
   - Expected: Contains entries for `openai` and `python-dotenv` (and optionally `flask-cors`).
[x] 56.2 Verify frontend dependencies
   - Action: Open `frontend/package.json`
   - Expected: Includes the OpenAI TypeScript Agents SDK dependency and frontend test tooling (e.g., `vitest`).
[x] 56.3 Verify environment example
   - Action: Open `backend/.env.example`
   - Expected: Contains `OPENAI_API_KEY`, `OPENAI_REALTIME_MODEL`, and optionally `OPENAI_API_BASE`; copying to `.env` should be sufficient to enable token issuance.
[x] 56.4 Confirm Vite proxy remains intact
   - Action: Open `frontend/vite.config.ts`
   - Expected: `/api` requests proxy to the backend; the realtime token endpoint is reachable from the frontend during development.
<!-- ReSpecT v0.1.0 -->