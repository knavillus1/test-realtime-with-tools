# PRD-23: Realtime Voice Phase 1 (Full‑Duplex WebRTC)
`Status`: COMPLETED
`Referenced by`: TASKPRD-38
## Overview
Implement Phase 1 of realtime voice interaction that allows a web user to connect the microphone from the browser, start and stop a full‑duplex session, mute/unmute mic, and hear streamed voice responses. The solution will use OpenAI’s Realtime API over WebRTC with backend‑minted ephemeral tokens. Although this is a demo, realtime code will live in a separate package to support future growth (voice/style selection UI, tool calling, transcripts, multi‑device, etc.).

## Technical Considerations
- Languages/Frameworks: Frontend React + Vite + TypeScript; Backend Flask (Python 3.11). Realtime transport via WebRTC to OpenAI Realtime; no API keys in the browser.
- Packages and Boundaries: Introduce `packages/realtime-client` (browser SDK/utilities) and `packages/realtime-server` (backend utilities and token mint). Frontend and backend import these packages rather than embedding realtime code inline.
- Token Security: Backend mints short‑lived ephemeral tokens for the browser. Tokens are scoped and time‑boxed; the permanent OpenAI API key remains server‑side only.
- Audio I/O: Browser mic captured via `getUserMedia`. Playback via Web Audio / `<audio>` using the remote WebRTC track from the model. Latency optimized by avoiding unnecessary processing.
- Default Voice/Style: Configure a default voice and style in code. UI includes only connect, start/stop, mute/unmute in Phase 1; provide hooks/params to enable future voice/style selection without refactoring package boundaries.
- Browser Target: Chrome (latest) for Phase 1. Others may work but are out of scope for acceptance.
- Dev Integration: Preserve current dev workflow (Vite proxy to Flask). Add a Flask endpoint for token minting and a small frontend component that uses the new client package.
- Observability: Console logging for session lifecycle and errors; no PII. Basic metrics counters optional in Phase 1.

## Workspace Scope
- Project root: `/Users/kevinsullivan/code/test-app`.
- Add new top‑level directory: `packages/` with:
  - `packages/realtime-client/` — TypeScript client for browser: token fetch, WebRTC session setup/teardown, mic capture, mute/unmute, playback wiring, future extension points for voice/style.
  - `packages/realtime-server/` — Python utilities for Flask: ephemeral token minting helper(s) and validation; future server‑side bridges.
- Backend: Add route `POST /api/realtime/token` to mint ephemeral tokens using server‑side OpenAI credentials. No other backend routes required in Phase 1.
- Frontend: Add a minimal UI component (e.g., `VoiceDemo`) that uses `realtime-client` to connect, start/stop, and mute/unmute.
- Out of scope: persistence, user auth, transcripts, tool calling, multi‑voice UI, Safari/Firefox parity, production deployment.

## Reference Files
- `respect_doc_store/ASD-22_initial_scaffold.md` — Current architecture summary (Flask + React/Vite + startup orchestration).
- `respect_doc_store/completed/PRD-1_flask_react_vite_ts_scaffold.md` — Baseline scaffold PRD and patterns (dev proxy, startup).
- `respect_doc_store/guidance/openai_realtime.md` — Streaming/agent guidance (SSE vs Realtime), audio, and tool‑calling concepts.

## Architecture

### ADR-24: Realtime Architecture and Packaging (WebRTC + Ephemeral Tokens)
`Status`: REPLACED
**Context and Problem Statement**
We need low‑latency, full‑duplex voice interaction in the browser with a clean path to richer features later. The architecture must keep secret keys off the client, minimize coupling, and maintain clear package boundaries for future evolution.

**Decision Drivers**
- Full‑duplex voice with minimal latency and barge‑in potential.
- Security: no permanent API keys in the browser; short‑lived tokens only.
- Maintainability: separate packages for realtime concerns to enable iterative growth.
- Developer Experience: integrate with current Flask + Vite workflow.
- Extensibility: easy to add voice/style UI and tool calling later without rework.

**Considered Options**
1. Responses API with SSE downlink (server proxy) and separate uplink for audio.
2. WebSocket proxy via backend to stream to/from OpenAI (server‑managed duplex).
3. Direct OpenAI Realtime via WebRTC from browser using backend‑minted ephemeral tokens.
4. Embed realtime logic directly in frontend/backend without separate packages.

**Decision Outcome**
Chosen option: (3) Direct WebRTC to OpenAI Realtime using backend‑minted ephemeral tokens, plus clear package boundaries. Reject (4) — keep realtime code in `packages/` for long‑term maintainability. SSE/WebSocket proxy (1/2) reserved as potential fallbacks or server‑side mediation strategies in later phases.

**Rationale**
WebRTC delivers low‑latency, full‑duplex audio natively in browsers, matching realtime voice requirements. Ephemeral tokens prevent exposing permanent credentials. Package separation avoids future refactoring when features expand beyond the initial demo.

**Positive Consequences**
- Low‑latency, duplex audio; simpler media path (browser ↔ OpenAI).
- Strong security posture (short‑lived tokens only in browser).
- Clean layering via `packages/` improves reusability and growth.

**Negative Consequences**
- Requires implementing token minting and WebRTC signaling bootstrap.
- Chrome‑first scope; cross‑browser parity deferred.

**Implementation Notes**
- Backend: Flask route `POST /api/realtime/token` calls OpenAI to mint an ephemeral client/session token with short TTL and returns it to the browser.
- Client: `realtime-client` handles: token fetch, `getUserMedia`, create peer connection, attach local mic track, set remote audio sink, connect/start, mute/unmute, stop/teardown. Provide typed hooks for future voice/style parameters passed during session creation.
- Configuration: default model/voice defined in server/client config; overridable when hooks are later surfaced in UI.
- Observability: log session start/stop, token mint, error codes; avoid logging raw audio or PII.

## Requirements
### REQ-31: Full‑duplex WebRTC session
`Status`: COMPLETED
`Implementing Tasks`: TASK-40 (COMPLETED)
`Covering Tests`: UACC-47 (PASSED)
*Pattern*: Capability  
*Statement*: The system SHALL establish a full‑duplex WebRTC session between the browser and OpenAI Realtime, initiated from the frontend via a backend‑minted ephemeral token.  
*Rationale*: Enables natural, low‑latency voice interaction required for the demo.  
*Fit*: On Chrome, clicking Start establishes a session within 3 seconds; user hears model audio while speaking; Stop cleanly tears down the session without orphaned tracks.
*Priority*: Must
### REQ-32: Ephemeral token mint endpoint
`Status`: COMPLETED
`Implementing Tasks`: TASK-39 (COMPLETED)
`Covering Tests`: UACC-48 (PASSED)
*Pattern*: Interface contract  
*Statement*: The backend SHALL provide `POST /api/realtime/token` that returns a short‑lived ephemeral token usable by the browser to connect to OpenAI Realtime.  
*Rationale*: Keeps permanent API keys on the server; scopes client access.  
*Fit*: Calling the endpoint returns a token with TTL ≤ 60 seconds; connection attempts with expired tokens fail as expected (401/403).  
*Priority*: Must
### REQ-33: Microphone capture & permissions
`Status`: COMPLETED
`Implementing Tasks`: TASK-40 (COMPLETED)
`Covering Tests`: UACC-47 (PASSED)
*Pattern*: Capability  
*Statement*: The frontend SHALL request and manage microphone permissions and capture audio via `getUserMedia`, attaching the local track to the WebRTC session.  
*Rationale*: Provides upstream audio for realtime interaction.  
*Fit*: On first Start, browser prompts for mic permission; local track is attached and visible via WebRTC stats; denied permission surfaces a user‑visible error.  
*Priority*: Must
### REQ-34: Mute/unmute control
`Status`: COMPLETED
`Implementing Tasks`: TASK-41 (COMPLETED)
`Covering Tests`: UACC-47 (PASSED)
*Pattern*: State-driven  
*Statement*: The UI SHALL provide a mute/unmute toggle that enables/disables the upstream audio track without tearing down the session.  
*Rationale*: Basic conversational control without reconnect overhead.  
*Fit*: Toggling mute updates the local track enabled state and the model no longer receives audio; unmute resumes immediately.  
*Priority*: Must
### REQ-35: Start/Stop session control
`Status`: COMPLETED
`Implementing Tasks`: TASK-41 (COMPLETED)
`Covering Tests`: UACC-47 (PASSED)
*Pattern*: Process  
*Statement*: The UI SHALL provide Start and Stop controls to initiate and terminate the realtime session cleanly, releasing media and PeerConnection resources on Stop.  
*Rationale*: Explicit lifecycle control for predictable resource use.  
*Fit*: After Stop, no active tracks or peer connections remain; clicking Start again re‑establishes a new session successfully.  
*Priority*: Must
### REQ-36: Minimal UI with future hooks
`Status`: COMPLETED
`Implementing Tasks`: TASK-41 (COMPLETED)
`Covering Tests`: SACC-45 (PASSED)
*Pattern*: Interface contract  
*Statement*: The UI SHALL expose only connect/start, stop, and mute/unmute in Phase 1 while providing code‑level hooks for voice/style selection to be wired in later without refactoring packages.  
*Rationale*: Meet demo goals now and preserve forward compatibility.  
*Fit*: Code paths accept optional `voice` and `style` parameters; UI does not render selectors yet; defaults can be changed via config.  
*Priority*: Must
### REQ-37: Package separation for realtime
`Status`: COMPLETED
`Implementing Tasks`: TASK-42 (COMPLETED)
`Covering Tests`: SACC-45 (PASSED)
*Pattern*: Architectural  
*Statement*: Realtime logic SHALL be implemented in `packages/realtime-client` and `packages/realtime-server` and consumed by the frontend/backend rather than embedded in app code.  
*Rationale*: Maintainability and reuse as the demo evolves into a product.  
*Fit*: Frontend imports a client API from `packages/realtime-client`; backend uses helpers from `packages/realtime-server`. Removing these imports would remove realtime behavior with minimal code changes.  
*Priority*: Must
### REQ-25: Remote audio playback
`Status`: COMPLETED
`Implementing Tasks`: TASK-40 (COMPLETED)
`Covering Tests`: UACC-47 (PASSED)
*Pattern*: Capability  
*Statement*: The frontend SHALL play the model’s audio stream via the remote WebRTC track using Web Audio or an `<audio>` element.  
*Rationale*: Users must hear streamed responses in real time.  
*Fit*: On Start, remote audio is audible without manual user interaction beyond the initial gesture; volume respects system/output device settings.  
*Priority*: Must
### REQ-26: Error handling and user feedback
`Status`: COMPLETED
`Implementing Tasks`: TASK-43 (COMPLETED)
`Covering Tests`: SACC-46 (PASSED)
*Pattern*: Process  
*Statement*: The system SHALL surface human‑readable errors for microphone denial, token mint failure, connection failure, and mid‑session drops, and attempt a single safe reconnection when appropriate.  
*Rationale*: Improves usability and debuggability for demo scenarios.  
*Fit*: Simulated failures display an inline message; one reconnection attempt occurs for transient network errors; logs include error codes.  
*Priority*: Should
### REQ-27: Chrome‑first compatibility
`Status`: COMPLETED
`Implementing Tasks`: TASK-40 (COMPLETED),TASK-44 (COMPLETED)
`Covering Tests`: UACC-47 (PASSED)
*Pattern*: Environmental  
*Statement*: Phase 1 SHALL target Chrome (current stable) on macOS; behavior on other browsers is best‑effort only.  
*Rationale*: Focused scope reduces risk for initial demo.  
*Fit*: Verified on Chrome stable; known deviations on other browsers documented but not blockers.  
*Priority*: Must
### REQ-28: Security constraints
`Status`: COMPLETED
`Implementing Tasks`: TASK-39 (COMPLETED)
`Covering Tests`: UACC-48 (PASSED)
*Pattern*: Security  
*Statement*: No permanent OpenAI API key SHALL be present in frontend code or responses; only short‑lived ephemeral tokens are sent to the browser.  
*Rationale*: Protects credentials and limits exposure.  
*Fit*: Static scans of frontend bundle find no API key; network traces show ephemeral tokens only; tokens expire within defined TTL.  
*Priority*: Must
### REQ-29: Dev workflow compatibility
`Status`: COMPLETED
`Implementing Tasks`: TASK-39 (COMPLETED),TASK-42 (COMPLETED),TASK-44 (COMPLETED)
`Covering Tests`: SACC-45 (PASSED),UACC-47 (PASSED),UACC-48 (PASSED)
*Pattern*: Environmental  
*Statement*: The solution SHALL integrate with the existing Vite↔Flask dev workflow and `startup.sh` without breaking current hello‑world functionality.  
*Rationale*: Preserve developer experience and existing demos.  
*Fit*: Existing `/api/hello` and frontend page continue to work; new voice demo mounts alongside without CORS issues.  
*Priority*: Must
### REQ-30: Minimal logging, no PII
`Status`: COMPLETED
`Implementing Tasks`: TASK-39 (COMPLETED),TASK-43 (COMPLETED)
`Covering Tests`: SACC-46 (PASSED),UACC-48 (PASSED)
*Pattern*: Operational  
*Statement*: The system SHALL log session lifecycle events and errors without recording raw audio, transcripts, or PII.  
*Rationale*: Respect privacy while enabling troubleshooting.  
*Fit*: Logs show session start/stop and error summaries; no audio payloads or user content are persisted.  
*Priority*: Must

## Acceptance Tests
### UACC-47: Realtime Voice Smoke Test (Start/Stop, Mute/Unmute, Audio)
`Status`: PASSED
*Tests*: REQ-31,REQ-33,REQ-25,REQ-34,REQ-35,REQ-27,REQ-29 

**Test Objective:**
Validate end-to-end realtime voice operation in Chrome: start/stop session, mute/unmute mic, and hear remote audio, while preserving the existing dev workflow.

**Prerequisites:**
- macOS with Chrome (current stable).
- Microphone available and permitted.
- Environment variable `OPENAI_API_KEY` set for the backend.
- Dev servers running via `./startup.sh`.

**Test Steps:**
[x] 47.1 Run `./startup.sh` and open `http://localhost:5173`.
   - Expected: The page renders and shows "Backend says: Hello from Flask" (dev workflow intact).
[x] 47.2 In the Realtime Voice Demo, click Start and allow microphone permissions.
   - Expected: A full-duplex session establishes within ~3 seconds; remote audio becomes audible.
[x] 47.3 Click Mute and speak briefly.
   - Expected: Upstream audio is disabled; model stops responding during mute.
[x] 47.4 Click Unmute, then Stop.
   - Expected: Responses resume on Unmute; Stop tears down the session cleanly (no active tracks), and Start works again.
### UACC-48: Backend Token Endpoint and Security Checks
`Status`: PASSED
*Tests*: REQ-32,REQ-28,REQ-30,REQ-29 

**Test Objective:**
Verify `POST /api/realtime/token` mints a short-lived token, exposes no permanent API key, and logs are minimal and non-PII.

**Prerequisites:**
- Backend running with `OPENAI_API_KEY` configured.
- Terminal access with `curl` and `jq` available (optional for pretty-print).

**Test Steps:**  
[x] 48.1 Request a token: `curl -s -X POST http://localhost:5000/api/realtime/token | jq '.'`.  
   - Expected: JSON response contains an ephemeral token and TTL ≤ 60 seconds; no permanent API key present in the payload.  
[x] 48.2 Wait for (TTL + 5s) and retry using the same token (via the app or a client script if available).  
   - Expected: Attempt fails with 401/403 as the token is expired.  
[x] 48.3 Inspect backend logs during mint and use.  
   - Expected: Minimal lifecycle entries (mint success/failure); no raw audio, transcripts, PII, or permanent secrets.  
[x] 48.4 Inspect the frontend bundle (e.g., `frontend/dist` if built) for secrets.  
   - Expected: No permanent OpenAI API key appears anywhere in client code or served responses.
### SACC-45: Code Structure and Packaging Verification
`Status`: PASSED
*Tests*: REQ-37,REQ-29,REQ-36 

**Test Objective:**
Confirm realtime code is isolated in `packages/` and imported by app layers; verify minimal UI exposes hooks for voice/style without breaking the existing dev workflow.

**Prerequisites:**
- Access to repository workspace.

**Test Steps:**
[x] 45.1 Verify package layout.
   - Expected: `packages/realtime-client/` (TS) and `packages/realtime-server/` (Python) exist with expected sources and configs.  
[x] 45.2 Verify backend imports server package.  
   - Action: Open `backend/app.py` and any `backend/routes/realtime.py` module.
   - Expected: Imports reference `packages/realtime-server` (e.g., helper from `realtime_server`), and route `POST /api/realtime/token` is registered.  
[x] 45.3 Verify frontend imports client package.
   - Action: Open `frontend/src/VoiceDemo.tsx` and imports.
   - Expected: Imports reference `packages/realtime-client` API (e.g., `createRealtimeClient`).  
[x] 45.4 Confirm UI hooks for voice/style exist but are not rendered.
   - Action: Review client API and `VoiceDemo` props/usage.
   - Expected: Optional `voice`/`style` parameters are accepted in code paths without visible selectors in the UI.  
[x] 45.5 Ensure dev workflow remains intact.
   - Action: Inspect `startup.sh`, `frontend/vite.config.ts` proxy, and existing hello-world route.
   - Expected: Original endpoints and pages continue to work alongside the new demo.
### SACC-46: Error Handling and Minimal Logging
`Status`: PASSED
*Tests*: REQ-26,REQ-30 

**Test Objective:**
Verify user-facing error messages for mic denial, token mint failure, connection failure, and mid-session drops; ensure only minimal, non-PII logging.

**Prerequisites:**
- Access to `frontend/src/VoiceDemo.tsx` and `packages/realtime-client` sources.
- Access to backend logs/config.

**Test Steps:**
[x] 46.1 Inspect error surfaces in UI.
   - Action: Review `VoiceDemo.tsx` for displayed error messages covering mic permission denial, token fetch failure, connection failure, and disconnect events.
   - Expected: Actionable, human-readable messages exist for each case.
[x] 46.2 Verify single safe reconnection attempt.
   - Action: Review connection state handling in `realtime-client` (e.g., WebRTC/disconnect handlers).
   - Expected: One automatic retry occurs for transient failures; no infinite loops.
[x] 46.3 Confirm minimal logging without PII/audio.
   - Action: Review logging statements in client and server token mint path.
   - Expected: Lifecycle summaries only; no raw audio, transcripts, or secrets.
[x] 46.4 Check expiry handling.
   - Action: Ensure expired tokens are treated as invalid and surfaced gracefully in UI/logs.
   - Expected: Clear error path and no crash.
<!-- ReSpecT v0.1.0 -->