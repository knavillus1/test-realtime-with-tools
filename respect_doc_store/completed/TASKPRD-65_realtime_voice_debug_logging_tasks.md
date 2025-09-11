# TASKPRD-65: Realtime Voice Debug Logging Tasks
`Status`: COMPLETED
*Parent*: PRD-57: Realtime Voice Debug Logging Toggle  

## Workspace Scope
Repository root with focus on frontend changes only.
- Frontend: `frontend/src/routes/RealtimeVoice.tsx`, `frontend/src/services/realtimeClient.ts`, and a small new logging helper under `frontend/src/services/`
- Backend: No changes

## Pre-Development Project Tree
frontend/src
├── App.tsx
├── main.tsx
├── routes
│   ├── Hello.tsx
│   └── RealtimeVoice.tsx
└── services
    ├── realtimeClient.test.ts
    └── realtimeClient.ts

## Relevant Files
- `frontend/src/routes/RealtimeVoice.tsx` - Realtime voice demo route and UI controls
- `frontend/src/services/realtimeClient.ts` - Minimal WebRTC + token client for OpenAI Realtime
- `frontend/src/services/realtimeClient.test.ts` - Existing tests for the client
- `respect_doc_store/guidance/prd-instructions.md` - Feature guidance

### Proposed New Files
- `frontend/src/services/realtimeLogger.ts` - Structured logging helper with redaction policy; no-op when disabled

### Existing Files Modified
- `frontend/src/routes/RealtimeVoice.tsx` - Add Debug toggle UI and wire state into client
- `frontend/src/services/realtimeClient.ts` - Add `debug` flag, structured log helper calls, and redactions
- `README.md` - Document Debug toggle usage and scope

## Implementation Tasks

### TASK-66: Add Debug toggle UI to Realtime Voice page
`Status`: COMPLETED
[x] 66.1 Add a Debug checkbox/toggle to `RealtimeVoice.tsx` UI near Start/Mute/Stop  
[x] 66.2 Add `debug` React state (default false) and render control bound to it  
[x] 66.3 Thread debug state into `RealtimeVoiceClient` by calling `setDebug(debug)`  
[x] 66.4 Ensure debug resets to false on component unmount/stop paths  
*Implements*: REQ-59,REQ-62  
*Description*: Add a compact checkbox/toggle labeled "Debug" to `/realtime-voice`, default OFF. Placed near Start/Mute/Stop controls. Thread the toggle state to the client instance.  
*Acceptance Criteria*:
- Toggle visible and disabled by default on page load  
- Toggling ON/OFF updates client debug state immediately  
- Debug state does not persist across reloads
### TASK-67: Introduce structured logger with redaction policy
`Status`: COMPLETED
[x] 67.1 Create `frontend/src/services/realtimeLogger.ts` with enabled/disabled modes  
[x] 67.2 Add methods: `debug/info/warn/error` with `[realtime]` prefix  
[x] 67.3 Implement redaction helpers for tokens and SDP metadata  
[x] 67.4 Export factory `createRealtimeLogger(enabled: boolean)` returning no-op when disabled  
*Implements*: REQ-61,REQ-63  
*Description*: Create `realtimeLogger.ts` to centralize a `[realtime]`-prefixed logger supporting levels and lazy formatting. Provide helpers for safe redaction of sensitive values (e.g., tokens, SDP). Export a no-op implementation when disabled.  
*Acceptance Criteria*:
- Logger prefixes `[realtime]` and supports `debug`, `info`, `warn`, `error`  
- Redaction helpers for tokens and SDP (e.g., show type + length, never full values)  
- No-op fast path when disabled (minimal overhead)
### TASK-68: Wire client debug flag and lifecycle logging
`Status`: COMPLETED
[x] 68.1 Add `debugEnabled` field and `setDebug(enabled:boolean)` to client  
[x] 68.2 Integrate `createRealtimeLogger` and store instance on client  
[x] 68.3 Add logs for token fetch start/success/failure and redaction  
[x] 68.4 Add logs for getUserMedia start/success/failure  
[x] 68.5 Add logs for RTCPeerConnection creation, local track add, ontrack  
[x] 68.6 Add logs for offer creation, setLocalDescription, SDP POST result, setRemoteDescription  
[x] 68.7 Add logs for mute toggled and stop/teardown  
*Implements*: REQ-60,REQ-63  
*Description*: Add a `debug` flag and `setDebug()` API to `RealtimeVoiceClient`. When enabled, log key lifecycle events: token fetch start/success/failure, `getUserMedia` start/success/failure, RTCPeerConnection creation, local track add, `ontrack` fired, offer creation, `setLocalDescription`, SDP POST start/result, `setRemoteDescription`, mute toggled, stop/teardown.  
*Acceptance Criteria*:
- Default `debug=false`; `setDebug(true)` enables logs  
- Logs include timestamps and consistent event naming  
- No sensitive values printed (uses redaction helpers)
### TASK-69: Integrate UI toggle with client debug state
`Status`: COMPLETED
[x] 69.1 Ensure `RealtimeVoice.tsx` toggle calls `client.setDebug(enabled)` on change  
[x] 69.2 Confirm `RealtimeVoiceClient` updates logger dynamically when debug changes  
[x] 69.3 Make logger always print errors even when disabled  
*Implements*: REQ-59,REQ-62,REQ-63  
*Description*: Ensure the page toggle updates client debug state both before and after session start. Verify that turning debug off mid-session stops further debug logs (except errors).  
*Acceptance Criteria*:
- Toggling debug before Start affects subsequent logs  
- Toggling debug during an active session takes effect immediately  
- Errors still surface via `console.error` regardless of debug state
### TASK-70: Sanitize all sensitive logging points
`Status`: COMPLETED
[x] 70.1 Verify no raw tokens or auth headers are logged  
[x] 70.2 Replace any SDP prints with `sdpSummary()` usage  
[x] 70.3 Ensure token prints use `redactToken()`  
*Implements*: REQ-61  
*Description*: Audit all new logs to ensure tokens, auth headers, and raw SDP bodies are never printed. Replace with redacted placeholders or metadata (e.g., lengths, hashes).  
*Acceptance Criteria*:
- No token/secret values appear in the console  
- SDP logs contain only type and size or a short hash  
- Review confirms no sensitive fields reachable via string interpolation
### TASK-71: Update README with Debug toggle usage
`Status`: COMPLETED
[x] 71.1 Add a Debug section under the Realtime Voice demo instructions  
[x] 71.2 Describe categories of events logged and redaction policy  
[x] 71.3 Note default OFF behavior and that backend is unchanged  
*Implements*: REQ-64  
*Description*: Document where the Debug toggle lives, what it logs, and its default OFF behavior. Clarify that logs are in-browser only and sanitized.  
*Acceptance Criteria*:
- README section added under the realtime demo instructions  
- Mentions categories of events logged and privacy/safety notes  
- Notes that backend remains unchanged