# PRD-30: Realtime Voice Demo (WebRTC + Agents SDK)
`Status`: ACTIVE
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
`Status`: NEW
`Implementing Tasks`: TASK-46 (NEW)
*Pattern*: Event-driven  
*Statement*: WHEN the frontend requests a token at `/api/realtime/token`, THEN the backend SHALL return a short‑lived ephemeral token for OpenAI Realtime (JSON 200) derived from `OPENAI_API_KEY` without exposing the key.  
*Rationale*: Secure client connection to Realtime API.  
*Fit*: `GET /api/realtime/token` returns JSON with token and expiry; works from browser via Vite proxy; includes simple origin check and basic rate limiting.  
*Priority*: Must
### REQ-39: Frontend route `/realtime-voice`
`Status`: NEW
`Implementing Tasks`: TASK-47 (NEW)
*Pattern*: Event-driven  
*Statement*: WHEN navigating to `/realtime-voice`, THEN the app SHALL render a minimal page with Start, Mute, and Stop controls and use the latest TypeScript Agents SDK to manage a WebRTC session to OpenAI Realtime.  
*Rationale*: Provide a discoverable demo route and minimal UX.  
*Fit*: Visiting `/realtime-voice` shows the controls; Start triggers mic permission and connects; Mute toggles local audio track; Stop ends the session and releases resources.  
*Priority*: Must
### REQ-40: Audio send/receive over WebRTC
`Status`: NEW
`Implementing Tasks`: TASK-47 (NEW)
*Pattern*: State-driven  
*Statement*: WHILE a session is active, THEN the client SHALL send the local mic track to the model and play the remote audio track from the model in the page.  
*Rationale*: Demonstrate duplex audio with minimal UI.  
*Fit*: Remote audio becomes audible after Start; Mute silences the local track; Stop halts audio and tears down connection.  
*Priority*: Must
### REQ-41: No persistence of user audio/data
`Status`: NEW
*Pattern*: State-driven  
*Statement*: WHILE using the demo, THEN the system SHALL not persist user audio or transcripts.  
*Rationale*: Privacy and MVP simplicity.  
*Fit*: No files or database writes occur; only runtime media streams in memory.  
*Priority*: Must
### REQ-42: Backend module structure
`Status`: NEW
`Implementing Tasks`: TASK-46 (NEW)
*Pattern*: State-driven  
*Statement*: WHEN implementing backend logic, THEN the code SHALL be organized under `backend/routes/realtime.py` (blueprint) and `backend/services/openai_tokens.py` (token issuance).  
*Rationale*: Separation of concerns and testability.  
*Fit*: Flask app registers realtime blueprint; services module encapsulates token generation and validation.  
*Priority*: Should
### REQ-43: Frontend module structure
`Status`: NEW
`Implementing Tasks`: TASK-47 (NEW)
*Pattern*: State-driven  
*Statement*: WHEN implementing frontend logic, THEN the code SHALL be organized as `src/routes/RealtimeVoice.tsx`, `src/services/realtimeClient.ts`, and small UI component(s) under `src/components/`.  
*Rationale*: Clarity, reuse, and testability.  
*Fit*: Route file renders controls; service encapsulates Agents SDK session lifecycle; components remain light.  
*Priority*: Should
### REQ-44: Environment configuration and `.env.example`
`Status`: NEW
`Implementing Tasks`: TASK-46 (NEW),TASK-48 (NEW)
*Pattern*: Event-driven  
*Statement*: WHEN preparing the backend, THEN a `.env.example` SHALL be added at repository/backend root including `OPENAI_API_KEY` and optional `OPENAI_REALTIME_MODEL` and `OPENAI_API_BASE`.  
*Rationale*: Fast setup and consistent configuration.  
*Fit*: Copying `.env.example` to `.env` and setting `OPENAI_API_KEY` enables token issuance.  
*Priority*: Must
### REQ-33: Dependency updates
`Status`: NEW
`Implementing Tasks`: TASK-48 (NEW)
*Pattern*: Event-driven  
*Statement*: WHEN installing dependencies, THEN the backend SHALL include packages to call OpenAI and load env (e.g., `openai`, `python-dotenv`, optional `flask-cors`), and the frontend SHALL include the latest OpenAI TypeScript Agents SDK plus test tooling.  
*Rationale*: Ensure required capabilities on both sides.  
*Fit*: `requirements.txt` or `pyproject` updated; `package.json` includes SDK and test deps.  
*Priority*: Must
### REQ-34: Update `startup.sh` as needed
`Status`: NEW
`Implementing Tasks`: TASK-49 (NEW)
*Pattern*: Event-driven  
*Statement*: WHEN running `./startup.sh`, THEN the script SHALL continue to start backend and frontend; if needed, export env and ensure deps are installed for the new demo.  
*Rationale*: Maintain single entry point for developers.  
*Fit*: Re-running `./startup.sh` after changes brings up both servers with the new route available.  
*Priority*: Should
### REQ-35: Unit tests and `run_tests.sh`
`Status`: NEW
`Implementing Tasks`: TASK-50 (NEW)
*Pattern*: Event-driven  
*Statement*: WHEN running tests, THEN backend unit tests SHALL cover token issuance logic and basic guards, and frontend unit tests SHALL cover session lifecycle wiring; a `run_tests.sh` script SHALL orchestrate both.  
*Rationale*: Baseline quality and verifiability.  
*Fit*: `pytest` runs backend tests; `vitest` runs frontend tests; `./run_tests.sh` exits 0 when both pass.  
*Priority*: Must
### REQ-36: Cross‑browser behavior (Chrome, Safari)
`Status`: NEW
`Implementing Tasks`: TASK-47 (NEW),TASK-51 (NEW)
*Pattern*: State-driven  
*Statement*: WHILE using supported browsers, THEN the demo SHALL work on latest Chrome and Safari, with user‑gesture Start enabling mic and audio playback per browser policies.  
*Rationale*: MVP usability across major browsers.  
*Fit*: Manual verification shows working audio send/receive in both browsers; Start is required to begin audio.  
*Priority*: Must
### REQ-37: Minimal documentation
`Status`: NEW
`Implementing Tasks`: TASK-51 (NEW)
*Pattern*: Event-driven  
*Statement*: WHEN documenting the feature, THEN the README SHALL include quickstart instructions for `/realtime-voice`, required env vars, and notes on Chrome/Safari behavior.  
*Rationale*: Developer onboarding.  
*Fit*: README mentions route, token endpoint, env, and Start/Mute/Stop UX.  
*Priority*: Should

<!-- ReSpecT v0.1.0 -->