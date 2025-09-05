# TASKPRD-38: Realtime Voice Phase 1 Tasks
`Status`: COMPLETED
*Parent*: PRD-23: Realtime Voice Phase 1 (Full‑Duplex WebRTC)  

## Workspace Scope
- Root: `/Users/kevinsullivan/code/test-app`
- Add `packages/` with:
  - `packages/realtime-client/` — TypeScript browser client (token fetch, WebRTC session, mic/remote audio, mute/unmute, hooks for voice/style).
  - `packages/realtime-server/` — Python helpers for Flask (ephemeral token mint/validation, config).
- Backend: Add `POST /api/realtime/token` for ephemeral token mint using server‑side OpenAI key.
- Frontend: Minimal `VoiceDemo` component using `realtime-client` with Start/Stop and Mute/Unmute.
- Out of scope: persistence, auth, transcripts, tool calling, multi‑voice UI, Safari/Firefox parity, prod deployment.

## Pre-Development Project Tree
```text
<root>
  backend/
    app.py
    requirements.txt
  frontend/
    index.html
    package.json
    src/
      App.tsx
      main.tsx
    tsconfig.json
    vite.config.ts
  startup.sh
```

## Relevant Files
- `backend/app.py` — Flask app and existing `/api/hello` endpoint.
- `frontend/vite.config.ts` — Dev proxy `/api` → Flask.
- `frontend/src/App.tsx` — Current sample page that fetches `/api/hello`.
- `startup.sh` — Dev orchestration for Flask and Vite.
- `respect_doc_store/ASD-22_initial_scaffold.md` — Current architecture.
- `respect_doc_store/PRD-23_realtime_voice_phase1_full_duplex_webrtc.md` — Parent PRD.
- `respect_doc_store/guidance/openai_realtime.md` — OpenAI Realtime guidance.

### Proposed New Files
- `packages/realtime-client/package.json` — Package metadata and build scripts.
- `packages/realtime-client/tsconfig.json` — TS build config for client package.
- `packages/realtime-client/src/index.ts` — Public API: create client, start/stop, mute/unmute.
- `packages/realtime-client/src/webrtc.ts` — PeerConnection setup, token exchange, track wiring.
- `packages/realtime-client/src/audio.ts` — Remote audio playback via HTMLAudioElement/Web Audio.
- `packages/realtime-server/pyproject.toml` — Python package metadata.
- `packages/realtime-server/realtime_server/__init__.py` — Package init.
- `packages/realtime-server/realtime_server/token.py` — Ephemeral token mint helper(s).
- `backend/routes/realtime.py` — Flask route `POST /api/realtime/token` using server helpers.
- `frontend/src/VoiceDemo.tsx` — Minimal UI component that uses `realtime-client`.

### Existing Files Modified
- `backend/app.py` — Register realtime route module and load config (API key, TTL).
- `frontend/src/main.tsx` — Mount `VoiceDemo` alongside existing content.
- `startup.sh` — Verify no regressions; optionally export needed env vars.

## Implementation Tasks

### TASK-39: Backend token mint endpoint and server utils
`Status`: COMPLETED
[x] 39.1 Scaffold realtime-server package and token helper  
[x] 39.2 Implement Flask route POST /api/realtime/token  
[x] 39.3 Config + TTL clamp + minimal logging  
[x] 39.4 Update requirements and register blueprint  
[x] 39.5 Verify no secret exposure in responses  
[x] 39.6 Add basic docs/comments for usage  
*Implements*: REQ-32,REQ-28,REQ-29,REQ-30  
*Description*: Add `packages/realtime-server` with token mint helper(s) and expose `POST /api/realtime/token` in Flask using the server‑side OpenAI API key. Enforce short TTL and never expose permanent credentials.  
*Acceptance Criteria*:
- `POST /api/realtime/token` returns an ephemeral token (TTL ≤ 60s).  
- Requests with expired/invalid tokens fail as expected (401/403).  
- No permanent API key appears in frontend code or responses.  
- Logs include token mint success/failure events only (no PII/audio).  
*Reference*:
- `respect_doc_store/guidance/openai_realtime.md`
### TASK-40: Realtime client package (browser/WebRTC)
`Status`: COMPLETED
[x] 40.1 Scaffold realtime-client package structure   
[x] 40.2 Implement token fetch helper and types   
[x] 40.3 Implement WebRTC setup: mic capture + RTCPeerConnection + SDP exchange   
[x] 40.4 Wire remote audio playback via <audio> element   
[x] 40.5 Expose createRealtimeClient API (start/stop, mute/unmute), minimal logs   
*Implements*: REQ-31,REQ-33,REQ-25,REQ-27  
*Description*: Create `packages/realtime-client` that fetches a token, creates an `RTCPeerConnection`, captures mic via `getUserMedia`, attaches local track(s), and plays the remote audio stream with minimal latency. Target Chrome stable for Phase 1.  
*Acceptance Criteria*:
- `createRealtimeClient()` establishes a full‑duplex session within ~3s on Chrome.  
- Mic permission requested on first Start; denied permission yields clear error.  
- Remote audio is audible via `<audio>` or Web Audio sink.  
- Includes TypeScript types and minimal console logs; no PII persisted.  
*Reference*:
- `respect_doc_store/guidance/openai_realtime.md`
### TASK-41: Minimal UI component (Start/Stop, Mute/Unmute)
`Status`: COMPLETED
[x] 41.1 Add frontend/src/VoiceDemo.tsx with Start/Stop, Mute/Unmute   
[x] 41.2 Wire createRealtimeClient with voice/style hooks   
[x] 41.3 Mount VoiceDemo alongside existing app   
*Implements*: REQ-34,REQ-35,REQ-36  
*Description*: Add `frontend/src/VoiceDemo.tsx` using `realtime-client` with Start/Stop and Mute/Unmute controls. Provide code‑level hooks for voice/style parameters without rendering selectors yet.  
*Acceptance Criteria*:
- Clicking Start connects and begins playback; Stop tears down cleanly (no orphaned tracks).  
- Mute toggles upstream audio track enabled state; Unmute resumes immediately.  
- Hooks/params exist to pass optional `voice`/`style` to the client.  
- Component mounts alongside existing app without breaking `/api/hello`.
### TASK-42: Package separation and workspace integration
`Status`: COMPLETED
[x] 42.1 Configure frontend tsconfig path alias to packages/realtime-client   
[x] 42.2 Update VoiceDemo import to use alias   
[x] 42.3 Verify backend imports from packages/realtime-server   
[x] 42.4 Confirm startup workflow unaffected (no changes required)   
*Implements*: REQ-37,REQ-29  
*Description*: Introduce `packages/` structure and wiring so frontend/backend import from `realtime-client` and `realtime-server` respectively. Ensure Vite/TypeScript and Python import paths resolve in dev.  
*Acceptance Criteria*:
- Frontend imports from `packages/realtime-client` build output or source (tsconfig paths).  
- Backend imports from `packages/realtime-server` Python package.  
- `startup.sh` dev workflow remains unchanged; both apps run concurrently.  
- Removing these imports removes realtime behavior with minimal code edits.
### TASK-43: Error handling and minimal logging (no PII)
`Status`: COMPLETED
[x] 43.1 Surface actionable errors in VoiceDemo (mic denial, token, connect)   
[x] 43.2 Ensure minimal lifecycle logging in client (no PII)   
[x] 43.3 Auto-retry once on transient failure/disconnect   
[x] 43.4 Handle mid-session drops via connection state events   
*Implements*: REQ-26,REQ-30  
*Description*: Centralize error surfaces for mic denial, token mint failure, connection failure, and mid‑session drops. Attempt a single safe reconnection for transient network errors. Keep logs minimal and free of user content.  
*Acceptance Criteria*:
- User‑visible errors appear inline in `VoiceDemo` with actionable text.  
- One automatic reconnection attempt occurs on transient failures.  
- Logs capture lifecycle and error summaries only; no audio/transcripts.
### TASK-44: Chrome‑first validation and workflow compatibility
`Status`: COMPLETED
[x] 44.1 Add manual Chrome test checklist (Start/Stop, Mute/Unmute, audio)   
[x] 44.2 Verify existing /api/hello and scaffold still work   
[x] 44.3 Document known non‑Chrome behaviors (not blockers)   
[x] 44.4 Summarize validation status and next steps   
*Implements*: REQ-27,REQ-29  
*Description*: Validate on Chrome stable (macOS). Document manual test steps and known deviations on other browsers. Ensure existing routes and pages keep working.  
*Acceptance Criteria*:
- Manual checklist verifies Start/Stop, Mute/Unmute, and audio playback on Chrome.  
- Existing `/api/hello` and scaffold page remain functional.  
- Known non‑Chrome behaviors documented without blocking release.  

#### Manual Test Checklist (Chrome stable on macOS)
- Preconditions: `OPENAI_API_KEY` set in environment; run `./startup.sh`.  
- Navigate to `http://localhost:5173` (Vite dev server).  
- On page load, verify `Backend says: Hello from Flask`.  
- In Realtime Voice Demo: Click `Start` and allow microphone permission when prompted.  
- Speak briefly; verify remote audio plays within ~3s.  
- Click `Mute`; speak again; verify the model no longer responds.  
- Click `Unmute`; verify responses resume.  
- Click `Stop`; ensure audio stops, tracks close, and you can `Start` again.  

#### Known Non‑Chrome Behaviors (Phase 1, not blockers)
- Safari: WebRTC autoplay policies may require a direct user gesture or explicit audio element interaction; expect occasional autoplay blocks.  
- Firefox: WebRTC SDP support and device permission prompts may differ; latency characteristics may vary.  
- Mobile browsers: Untested; additional permission and autoplay gating likely.  

#### Validation Status
- Dev workflow unchanged (`startup.sh` launches Flask and Vite; `/api/hello` remains intact).  
- UI mounts alongside existing app.  
- Realtime client uses ephemeral tokens; no API keys in frontend.