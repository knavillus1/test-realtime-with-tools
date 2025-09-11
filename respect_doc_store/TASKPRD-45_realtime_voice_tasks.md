# TASKPRD-45: Realtime Voice Demo Tasks
`Status`: ACTIVE
*Parent*: PRD-30: Realtime Voice Demo (WebRTC + Agents SDK)  

## Workspace Scope
Root: repository root. Work within existing `backend/` (Flask) and `frontend/` (React + Vite + TS). Scripts at repo root. Reference only guidance files listed by the parent PRD.

## Pre-Development Project Tree
AGENTS.md
startup.sh
README.md
backend/demo.py
backend/app.py
backend/requirements.txt
respect_doc_store/guidance/openai_realtime.md
respect_doc_store/guidance/typescript-agents-mpc.md
respect_doc_store/completed/PRD-1_greenfield_flask_react_vite_scaffold.md
respect_doc_store/completed/TASKPRD-14_scaffold_backend_frontend_startup.md
frontend/index.html
frontend/vite.config.ts
frontend/tsconfig.json
frontend/package.json
frontend/package-lock.json
frontend/src/routes/Hello.tsx
frontend/src/main.tsx
frontend/src/App.tsx

## Relevant Files
[Existing files to reference during development, including critical and key components involved but not modified, and guidance files referenced by the parent PRD.]

### Proposed New Files
- `backend/routes/realtime.py` - Flask blueprint exposing `/api/realtime/token`.
- `backend/services/openai_tokens.py` - Ephemeral token issuance using `OPENAI_API_KEY`.
- `backend/.env.example` - Example with `OPENAI_API_KEY`, `OPENAI_REALTIME_MODEL`, `OPENAI_API_BASE`.
- `frontend/src/services/realtimeClient.ts` - TypeScript Agents SDK session management (WebRTC, token fetch).
- `frontend/src/routes/RealtimeVoice.tsx` - Route UI with Start, Mute, Stop and audio playback element.
- `backend/tests/test_realtime_token.py` - Unit tests for token endpoint and guards.
- `frontend/src/services/realtimeClient.test.ts` - Unit tests for session lifecycle wiring (mocks for WebRTC/fetch).
- `run_tests.sh` - Orchestrates backend pytest and frontend vitest.

### Existing Files Modified
- `backend/app.py` - Register realtime blueprint; load env.
- `backend/requirements.txt` - Add OpenAI + env/cors deps.
- `startup.sh` - Ensure deps, export env, preserve idempotency.
- `frontend/package.json` - Add Agents SDK and test deps.
- `frontend/src/main.tsx` - Wire `/realtime-voice` route.
- `frontend/src/App.tsx` - Add link to `/realtime-voice` (optional for discoverability).
- `frontend/vite.config.ts` - Confirm `/api` proxy to backend.

## Implementation Tasks

### TASK-46: Backend realtime blueprint and token service
`Status`: NEW
*Implements*: REQ-38,REQ-42,REQ-44  
*Description*: Implement `backend/routes/realtime.py` exposing `GET /api/realtime/token` and `backend/services/openai_tokens.py` to issue short‑lived ephemeral tokens using `OPENAI_API_KEY`. Include basic origin check and lightweight rate limiting. Register blueprint in `backend/app.py`. Load env variables (dotenv).  
*Acceptance Criteria*:
- `/api/realtime/token` returns JSON 200 with token + expiry; never exposes long‑lived key.  
- Simple origin allowlist and basic rate limiting enforced.  
- Modules are imported and blueprint registered without circular deps.  
*Reference*:
- `respect_doc_store/guidance/openai_realtime.md`
### TASK-47: Frontend realtime client and route
`Status`: NEW
*Implements*: REQ-39,REQ-40,REQ-43,REQ-36  
*Description*: Create `src/services/realtimeClient.ts` using the latest TypeScript Agents SDK to manage session lifecycle: fetch ephemeral token, start WebRTC, attach local mic track on user gesture, play remote audio via `<audio>`. Implement `src/routes/RealtimeVoice.tsx` with Start (request mic + connect), Mute (toggle audio track), and Stop (tear down). Wire route in `src/main.tsx`.  
*Acceptance Criteria*:
- Visiting `/realtime-voice` shows Start/Mute/Stop.  
- Start initiates mic permission and session; remote audio audible after user gesture in Chrome and Safari.  
- Mute toggles local audio track; Stop ends session and releases media/resources.  
*Reference*:
- `respect_doc_store/guidance/typescript-agents-mpc.md`
- `respect_doc_store/guidance/openai_realtime.md`
### TASK-48: Dependencies and environment configuration
`Status`: NEW
*Implements*: REQ-33,REQ-44  
*Description*: Update backend `requirements.txt` to include `openai`, `python-dotenv`, optional `flask-cors`. Update frontend `package.json` to include the latest OpenAI TypeScript Agents SDK and testing deps. Add `backend/.env.example` with `OPENAI_API_KEY`, `OPENAI_REALTIME_MODEL`, `OPENAI_API_BASE`. Ensure Vite proxy continues to route `/api` to backend.  
*Acceptance Criteria*:
- `pip/uv` and `npm` installs succeed cleanly from a fresh checkout.  
- `.env.example` present; copying to `.env` enables token issuance.  
- Vite proxy continues to work with `/api` routes.
### TASK-49: Update startup script for new demo
`Status`: NEW
*Implements*: REQ-34  
*Description*: Adjust `startup.sh` as needed to preserve idempotency while ensuring backend and frontend deps are installed, env variables are exported where necessary, and both servers start reliably.  
*Acceptance Criteria*:
- Re-running `./startup.sh` remains idempotent.  
- Both servers start; `/realtime-voice` demo reachable; proxy to backend working.
### TASK-50: Tests and unified test runner
`Status`: NEW
*Implements*: REQ-35  
*Description*: Add backend tests for token endpoint success and guards (origin, rate limit). Add frontend unit tests for `realtimeClient` session lifecycle using mocks for fetch/WebRTC/audio. Implement `run_tests.sh` to run `pytest` and `vitest` and surface a combined exit code.  
*Acceptance Criteria*:
- `pytest` passes for backend token logic and guards.  
- `vitest` passes for session lifecycle behavior.  
- `./run_tests.sh` exits 0 when both pass and non‑zero if any fail.
### TASK-51: Documentation and discoverability
`Status`: NEW
*Implements*: REQ-37,REQ-36  
*Description*: Update `README.md` with quickstart for `/realtime-voice`, required env vars, and notes on Chrome/Safari audio policies (user‑gesture requirement). Optionally add a link to `/realtime-voice` in the home page for discoverability.  
*Acceptance Criteria*:
- README includes env/setup, route instructions, and browser notes.  
- Optional link to `/realtime-voice` appears on the landing page.

<!-- ReSpecT v0.1.0 -->