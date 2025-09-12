# PRD-57: Realtime Voice Debug Logging Toggle
`Status`: COMPLETED
`Referenced by`: TASKPRD-65
## Overview
Add an optional debug toggle to the existing `/realtime-voice` page that, when enabled by the user, surfaces console debug output for key Realtime API lifecycle events. The goal is to aid developers in observing session setup, media, and signaling flows without changing runtime behavior when debug is off. Debug is off by default and produces no additional logs unless explicitly enabled by the user.

## Technical Considerations
- Language/Frameworks: React + Vite + TypeScript (frontend); existing Flask backend unchanged
- Realtime connection: Current direct WebRTC approach to OpenAI Realtime API remains unchanged
- Logging surface: Browser console only; no backend persistence
- Safety: Never log secrets (e.g., API tokens) or raw SDP; redact sensitive values
- Switchability: Runtime UI toggle; no build-time flag required; default OFF
- Performance: Logging code must short-circuit when disabled to avoid measurable overhead

## Workspace Scope
- Root: Repository root (existing project)
- Frontend: Update `frontend/src/routes/RealtimeVoice.tsx` to add a Debug toggle control; enhance `frontend/src/services/realtimeClient.ts` with a debug mode and structured log helper
- Backend: No changes required (token and signaling behavior remain identical)

## Reference Files
- `respect_doc_store/guidance/prd-instructions.md`: High-level feature guidance

## Architecture

### ADR-58: UI-controlled, sanitized debug logging for Realtime Voice
`Status`: REPLACED
**Context and Problem Statement**
Developers need clear visibility into the Realtime Voice session lifecycle (token fetch, media acquisition, peer connection events, SDP exchange, mute/stop) to diagnose issues. Existing page is intentionally minimal and silent.

**Decision Drivers**
- Improve developer observability without altering session behavior
- Avoid logging sensitive data or increasing error risk
- Keep UI minimal and non-intrusive

**Considered Options**
1) UI toggle that gates console logging in the browser only  
2) Always-on verbose logging  
3) Backend logging or persistence

**Decision Outcome**
Choose (1) a UI toggle that enables structured, sanitized console logs in the browser.

**Rationale**
- Zero impact when disabled; explicit developer opt-in on page
- No backend changes or data retention concerns
- Sufficient for typical integration debugging

**Positive Consequences**
- Fast developer feedback; consistent, prefixed event logs
- Lower risk of accidental leakage with redaction policy

**Negative Consequences**
- Logs still require developer discipline to avoid oversharing
- Does not provide historical records beyond console session

**Implementation Notes**
- Provide a compact checkbox or switch in `/realtime-voice` header area
- Add a `debug` flag and `log()` helper in `RealtimeVoiceClient` that no-ops when disabled
- Redact sensitive fields e.g., tokens, raw SDP bodies; log lengths and hashes only when useful

## Requirements
### REQ-59: UI debug toggle control
`Status`: COMPLETED
`Implementing Tasks`: TASK-66 (COMPLETED),TASK-69 (COMPLETED)
`Covering Tests`: SACC-72 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN a user visits `/realtime-voice`, THEN the page SHALL present a disabled-by-default UI control labeled "Debug" that, when enabled, turns on console debug logging for the session.  
*Rationale*: Provide an explicit, discoverable means to enable diagnostics.  
*Fit*: A checkbox or toggle next to Start/Mute/Stop; default unchecked on load.  
*Priority*: Must
### REQ-60: Client debug flag and structured logs
`Status`: COMPLETED
`Implementing Tasks`: TASK-68 (COMPLETED)
`Covering Tests`: SACC-73 (PASSED)
*Pattern*: State-driven  
*Statement*: WHEN Debug is enabled, THEN the client SHALL emit structured console logs with a consistent prefix (e.g., `[realtime]`) for key lifecycle events: token fetch start/success/failure, `getUserMedia` start/success/failure, RTCPeerConnection creation, local track add, `ontrack` fired, offer creation, `setLocalDescription`, SDP POST start/result, `setRemoteDescription`, mute toggled, stop/teardown.  
*Rationale*: Improve observability of session setup and control flows.  
*Fit*: Logs appear only after enabling Debug; otherwise, only errors are printed.  
*Priority*: Must
### REQ-61: Redaction and safety
`Status`: COMPLETED
`Implementing Tasks`: TASK-67 (COMPLETED),TASK-70 (COMPLETED)
`Covering Tests`: SACC-74 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN logging, THEN the client SHALL NOT log secrets or raw sensitive data (e.g., full tokens, Authorization headers, full SDP bodies). Instead, log metadata (lengths, types) or redacted placeholders.  
*Rationale*: Prevent accidental exposure while debugging.  
*Fit*: Token values never appear in logs; SDP shown only as type + size or short hash.  
*Priority*: Must
### REQ-62: Default off and no persistence
`Status`: COMPLETED
`Implementing Tasks`: TASK-66 (COMPLETED),TASK-69 (COMPLETED)
`Covering Tests`: SACC-72 (PASSED)
*Pattern*: State-driven  
*Statement*: WHEN the page reloads, THEN Debug SHALL be OFF by default and SHALL NOT persist across sessions (no localStorage requirement).  
*Rationale*: Avoid unexpected verbose logging and respect privacy by default.  
*Fit*: Refreshing the page returns Debug to OFF; toggling affects only the current tab session.  
*Priority*: Should
### REQ-63: Minimal performance impact when off
`Status`: COMPLETED
`Implementing Tasks`: TASK-67 (COMPLETED),TASK-68 (COMPLETED),TASK-69 (COMPLETED)
`Covering Tests`: SACC-73 (PASSED)
*Pattern*: State-driven  
*Statement*: WHILE Debug is OFF, THEN logging code paths SHALL early-return or be otherwise no-op to avoid measurable overhead.  
*Rationale*: Maintain current performance characteristics.  
*Fit*: No console spam and negligible runtime cost when disabled.  
*Priority*: Should
### REQ-64: Documentation note
`Status`: COMPLETED
`Implementing Tasks`: TASK-71 (COMPLETED)
`Covering Tests`: SACC-75 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN updating documentation, THEN README SHALL include a brief note on the Debug toggle’s purpose and the categories of events it logs.  
*Rationale*: Aid discoverability and correct usage.  
*Fit*: README mentions the toggle on `/realtime-voice` and that it logs setup/media/signaling events without secrets.  
*Priority*: Should

## Acceptance Tests
### SACC-72: UI Debug Toggle visible and default-off
`Status`: PASSED
*Tests*: REQ-59,REQ-62 

**Test Objective:**
Verify the `/realtime-voice` page exposes a Debug toggle that is OFF by default and does not persist across reloads. Confirm the UI wires the toggle to the client debug state.

**Prerequisites:**
- Repository checked out locally
- No build required for static code inspection

**Test Steps:**
[x] 72.1 Open `frontend/src/routes/RealtimeVoice.tsx` and locate the Debug checkbox UI  
   - Expected: A labeled checkbox `Debug` is rendered near Start/Mute/Stop controls  
[x] 72.2 Verify default state handling  
   - Expected: `const [debug, setDebug] = useState(false)` appears; `setDebug(false)` is called on unmount/stop  
[x] 72.3 Verify client wiring from toggle  
   - Expected: onChange handler calls `(clientRef.current as any)?.setDebug?.(enabled)` with the checkbox value  
[x] 72.4 Confirm no persistence is used  
   - Expected: No `localStorage`/`sessionStorage` usage for the Debug flag in this route
### SACC-73: Client logging gated and lifecycle instrumentation present
`Status`: PASSED
*Tests*: REQ-60,REQ-63 

**Test Objective:**
Validate that the client exposes a `setDebug()` API that gates structured logging. When enabled, logs cover token fetch, getUserMedia, peer connection events (addTrack, ontrack), SDP offer/answer lifecycle, mute toggle, and teardown.

**Prerequisites:**
- Repository checked out locally

**Test Steps:**
[x] 73.1 Open `frontend/src/services/realtimeLogger.ts`  
   - Expected: `createRealtimeLogger(false)` returns no-ops for debug/info/warn and still prints errors; enabled mode prefixes `[realtime]` and timestamps  
[x] 73.2 Open `frontend/src/services/realtimeClient.ts` and search for `this.logger` usages  
   - Expected: Logs exist for `token:fetch:*`, `gum:*`, `pc:create`, `pc:addTrack`, `pc:ontrack`, `sdp:offer:create:*`, `sdp:setLocalDescription:*`, `sdp:exchange:post:*`, `sdp:setRemoteDescription:*`, `mute:toggled`, and `session:stop`  
[x] 73.3 Verify `setDebug(enabled)` updates logger  
   - Expected: Method `setDebug()` sets a flag and replaces the logger via `createRealtimeLogger(...)`  
[x] 73.4 Verify minimal overhead when disabled  
   - Expected: In disabled mode, `debug/info/warn` are no-ops; only `error` prints
### SACC-74: Sensitive data never logged
`Status`: PASSED
*Tests*: REQ-61 

**Test Objective:**
Ensure logging never exposes secrets or raw sensitive values, specifically API tokens and SDP bodies.

**Prerequisites:**
- Repository checked out locally

**Test Steps:**
[x] 74.1 Inspect token logging in `frontend/src/services/realtimeClient.ts`  
   - Expected: No raw token value is printed. Token logging uses `logger.redactToken(...)` only  
[x] 74.2 Inspect SDP logging in `frontend/src/services/realtimeClient.ts`  
   - Expected: No raw SDP text is printed. SDP logging uses `logger.sdpSummary(...)`  
[x] 74.3 Confirm no Authorization header or secret values appear in logs  
   - Expected: No code path prints Authorization headers or other secrets  
[x] 74.4 Review `frontend/src/services/realtimeLogger.ts` helpers  
   - Expected: Redaction helpers return metadata (length/hash) and never reveal full sensitive content
### SACC-75: README documents Debug toggle
`Status`: PASSED
*Tests*: REQ-64 

**Test Objective:**
Confirm the README includes a section describing the Debug toggle, its categories, safety, and default behavior.

**Prerequisites:**
- Repository checked out locally

**Test Steps:**
[x] 75.1 Open `README.md` and navigate to the Realtime Voice demo section  
   - Expected: A subsection "Debug Logging (optional)" exists  
[x] 75.2 Validate categories and safety notes  
   - Expected: Categories include token fetch, getUserMedia, peer connection events, SDP lifecycle, mute, teardown. Safety notes explain redaction of tokens and SDP  
[x] 75.3 Validate default and scope  
   - Expected: States Debug is OFF by default, does not persist across reloads, and backend behavior is unchanged
<!-- ReSpecT v0.1.0 -->