# PRD-102: Camera-Enabled Realtime Voice Agent
`Status`: COMPLETED
`Referenced by`: TASKPRD-115
## Overview
Enable a realtime voice agent in the browser to optionally use the camera. Add a user-facing checkbox to enable camera access. When enabled and permission is granted, present the camera capture tool to the agent. While the camera is connected, show a live preview; when a capture occurs (via model tool-call or user action), display the most recent capture beneath the live preview. Include structured debug logging guarded by an existing Debug toggle.

## Technical Considerations
- Language/Frameworks: React + Vite + TypeScript (frontend)
- Realtime: OpenAI Realtime over WebRTC with ephemeral session keys minted by backend
- SDK: OpenAI TypeScript Agents SDK `@openai/agents/realtime` for agent/session and tools
- Tools: `capture_camera` returns a PNG data URL; use `ImageCapture.grabFrame()` when available, fallback to canvas drawImage
- Tool choice: `auto` so the model requests captures as needed
- Privacy: Camera strictly opt-in; clear on-screen status when enabled
- Performance: Downscale to ~640px width by default; throttle capture frequency
- Logging: No secrets or raw SDP; redact and summarize; enable only when Debug is on
- Browser support: Latest Chrome and Safari; start actions must be user-gesture initiated

## Workspace Scope
- Root: Repository root (current project)
- Backend: Reuse existing ephemeral token issuance endpoint (no change expected)
- Frontend:
  - Update `frontend/src/routes/RealtimeVoice.tsx` to add a Camera Enabled checkbox, a live video preview, and a Most Recent Capture display panel
  - Wire a `capture_camera` tool into the realtime agent/session (new module under `frontend/src/tools/`)
  - Ensure the tool is only registered/exposed when Camera Enabled is true
  - Integrate structured debug logging in the existing realtime client/service

## Reference Files
- `respect_doc_store/guidance/prd-instructions.md`: High-level PRD instruction
- `respect_doc_store/guidance/camera-enabled-realtime-agents-guidance.md`: Technical guidance for camera capture tools and Realtime SDK wiring

## Architecture

### ADR-103: Gate camera capabilities behind explicit opt-in
`Status`: REPLACED
**Context and Problem Statement**
Camera access requires clear consent and a simple control to disable at any time.

**Decision Drivers**
- User privacy and consent
- Predictable agent behavior (tools only appear when permitted)
- Minimal UI complexity

**Considered Options**
1) Always register camera tool (decide at call-time)  
2) Register and expose camera tool only when the user enables it (opt-in)

**Decision Outcome**
Choose (2) Expose/register camera tool only when the user has enabled camera.

**Rationale**
Reduces unintended prompts/permission requests; keeps UX explicit and safe.

**Positive Consequences**
- Clear, reversible user control  
- Fewer surprising tool-call prompts

**Negative Consequences**
- Tool availability can change during a session; needs UI state wiring

**Implementation Notes**
- Tie tool registration to a Camera Enabled toggle in `RealtimeVoice.tsx`  
- If toggled off mid-session, remove the tool and stop video tracks
### ADR-104: Implement camera capture tool with live preview
`Status`: REPLACED
**Context and Problem Statement**
The agent occasionally needs visual context. Captures should be fast, throttled, and displayed in the UI.

**Decision Drivers**
- Low-latency capture path  
- Portable implementation across modern browsers  
- Clear visual feedback to users

**Considered Options**
1) `ImageCapture.grabFrame()` if supported; fallback to canvas extraction  
2) Screenshot the page or DOM nodes  
3) External native extension

**Decision Outcome**
Choose (1) `ImageCapture` with canvas fallback as a self-contained browser solution.

**Rationale**
Delivers good performance and minimal dependencies; avoids heavy or platform-specific code.

**Positive Consequences**
- Simple and fast capture path  
- Easy to downscale images prior to sending

**Negative Consequences**
- Some environments lack `ImageCapture`; fallback needed

**Implementation Notes**
- Maintain a reusable `MediaStream` while camera is enabled  
- Downscale to a default width (≈640px) before returning a PNG data URL  
- Update UI: show live `<video>` preview; render “Most Recent Capture” image beneath

## Requirements
### REQ-108: Camera enable toggle in UI
`Status`: COMPLETED
`Implementing Tasks`: TASK-116 (COMPLETED)
`Covering Tests`: UACC-123 (PASSED)
*Pattern*: State-driven  
*Statement*: WHILE using the realtime voice page, THEN the UI SHALL provide a “Camera Enabled” checkbox to opt in/out of camera features.  
*Rationale*: Explicit user consent and control over camera access.  
*Fit*: A labeled checkbox exists near Start/Mute/Stop; state persists while on the page.  
*Priority*: Must
### REQ-109: Expose camera tool only when enabled
`Status`: COMPLETED
`Implementing Tasks`: TASK-117 (COMPLETED),TASK-118 (COMPLETED),TASK-120 (COMPLETED)
`Covering Tests`: UACC-125 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN Camera Enabled is true, THEN the agent SHALL register and expose a `capture_camera` tool; WHEN false, THEN the tool SHALL be absent and any tracks SHALL stop.  
*Rationale*: Prevent unintended prompts and align tool availability with consent.  
*Fit*: Inspect agent/session configuration shows tool present only when enabled; video tracks stop when disabled.  
*Priority*: Must
### REQ-110: Live preview while camera is enabled
`Status`: COMPLETED
`Implementing Tasks`: TASK-116 (COMPLETED),TASK-117 (COMPLETED)
`Covering Tests`: UACC-123 (PASSED)
*Pattern*: State-driven  
*Statement*: WHILE camera permission is granted AND the toggle is enabled, THEN a live camera preview SHALL render in the UI.  
*Rationale*: Provide visual confirmation and framing before captures.  
*Fit*: `<video>` element shows live feed; disappears or pauses when disabled/permission revoked.  
*Priority*: Must
### REQ-111: Display last captured image
`Status`: COMPLETED
`Implementing Tasks`: TASK-116 (COMPLETED),TASK-117 (COMPLETED)
`Covering Tests`: UACC-124 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN a capture completes (via tool or user action), THEN the UI SHALL display the most recent image beneath the live preview.  
*Rationale*: Give immediate feedback on what was sent to the model.  
*Fit*: Latest image is visible and updates with each capture; includes basic metadata (e.g., dimensions).  
*Priority*: Must
### REQ-112: Structured debug logging (redacted)
`Status`: COMPLETED
`Implementing Tasks`: TASK-119 (COMPLETED)
`Covering Tests`: SACC-122 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN Debug mode is enabled, THEN the client SHALL log structured events for permission state, tool calls, capture timing/size, and model responses, WITHOUT exposing secrets or raw SDP.  
*Rationale*: Aid diagnostics while maintaining safety.  
*Fit*: Logs show redacted token summaries, no raw SDP; capture timing and image byte-length summarized.  
*Priority*: Must
### REQ-113: Capture quality and throttling
`Status`: COMPLETED
`Implementing Tasks`: TASK-117 (COMPLETED),TASK-121 (COMPLETED)
`Covering Tests`: UACC-124 (PASSED)
*Pattern*: State-driven  
*Statement*: WHILE camera is enabled, THEN captures SHALL be downscaled to a default width ≈640px (configurable) and SHALL be throttled to a minimum interval (e.g., ≥3000 ms) to manage bandwidth and cost.  
*Rationale*: Performance and cost control.  
*Fit*: Code paths demonstrate downscale and throttle guard; observed network shows reasonable size/frequency.  
*Priority*: Should
### REQ-114: Graceful handling of denied permission
`Status`: COMPLETED
`Implementing Tasks`: TASK-120 (COMPLETED)
`Covering Tests`: UACC-123 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN the user denies camera permission, THEN the UI SHALL continue in voice-only mode and SHALL present a non-blocking notice; the tool remains unavailable.  
*Rationale*: Robust UX when camera is not permitted.  
*Fit*: Deny flows keep voice features working; no repeated permission loops.  
*Priority*: Must
### REQ-105: Agent prompt and tool usage
`Status`: COMPLETED
`Implementing Tasks`: TASK-118 (COMPLETED)
`Covering Tests`: UACC-125 (PASSED)
*Pattern*: State-driven  
*Statement*: WHILE camera is enabled, THEN agent instructions SHALL mention image capture availability and the agent toolChoice SHALL be `auto` so the model requests captures as needed.  
*Rationale*: Make capture discoverable and model-driven.  
*Fit*: Agent configuration shows instructions updated; tool calls observed during relevant tasks.  
*Priority*: Should
### REQ-106: Browser support and gesture requirements
`Status`: COMPLETED
`Implementing Tasks`: TASK-120 (COMPLETED)
`Covering Tests`: UACC-126 (PASSED)
*Pattern*: State-driven  
*Statement*: WHILE using latest Chrome and Safari, THEN live preview and captures SHALL function as specified; session start SHALL require a user gesture.  
*Rationale*: Baseline cross-browser behavior and policy compliance.  
*Fit*: Manual verification on both browsers; start controlled by a button.  
*Priority*: Should
### REQ-107: No secrets in UI/logs
`Status`: COMPLETED
`Implementing Tasks`: TASK-119 (COMPLETED)
`Covering Tests`: SACC-122 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN logging or displaying diagnostic information, THEN the client SHALL NOT expose API keys, ephemeral tokens, or raw SDP bodies; helpers SHALL redact and summarize.  
*Rationale*: Security and privacy hygiene.  
*Fit*: Code inspection and log samples confirm redaction; PRD-76 patterns reused.  
*Priority*: Must

## Acceptance Tests
### UACC-123: Enable Camera and Permission Handling
`Status`: PASSED
*Tests*: REQ-108,REQ-110,REQ-114 

**Test Objective:**
Validate that the Camera Enabled toggle appears near Start/Mute/Stop, permission is explicitly requested, live preview only renders when permission is granted, and denial shows a non-blocking notice while voice features continue.

**Prerequisites:**
- App is running locally with the Realtime Voice route accessible
- Test on latest Chrome or Safari

**Test Steps:**
[x] 123.1 Open the Realtime Voice page. Verify presence of Start, Mute/Unmute, Stop, and the Camera Enabled checkbox.  
   - Expected: Controls are visible; Start is enabled before session; Camera toggle is present.  
[x] 123.2 Check Camera Enabled and grant camera permission in the browser prompt.  
   - Expected: Live preview appears in the Camera panel; no blocking dialogs remain.  
[x] 123.3 Uncheck Camera Enabled.  
   - Expected: Live preview disappears; camera tracks stop.  
[x] 123.4 Repeat step 1–2 but deny permission (or block camera).  
   - Expected: A non-blocking notice indicates denied/unavailable camera; voice-only features remain usable (Start/Stop still work).
### UACC-124: Most Recent Capture Display and Quality
`Status`: PASSED
*Tests*: REQ-111,REQ-113 

**Test Objective:**
Validate that the Most Recent Capture panel updates after a capture and that captured images are downscaled to ~640px width; verify throttling prevents captures faster than the minimum interval.

**Prerequisites:**
- Camera Enabled and granted; live preview visible
- Debug toggle enabled (to reveal debug capture buttons)

**Test Steps:**
[x] 124.1 Click “Capture Still (Debug)”.  
   - Expected: Most Recent Capture displays a new image beneath the live preview.  
[x] 124.2 Click “Capture Still (Debug)” again after reframing.  
   - Expected: The Most Recent Capture updates to the new image.  
[x] 124.3 Click “Capture Throttled (Debug)” twice within 3 seconds.  
   - Expected: The second attempt is throttled (visible error in console) and the displayed image does not change.  
[x] 124.4 Inspect the captured image dimensions (e.g., via DevTools).  
   - Expected: Width is approximately 640px (aspect preserved); file size appears reasonable for PNG.
### UACC-125: Tool Exposure and Agent Instructions
`Status`: PASSED
*Tests*: REQ-109,REQ-105 

**Test Objective:**
Validate that the realtime session exposes the `capture_camera` tool only when Camera Enabled is true (and permission granted) and that agent instructions reflect capture availability with tool choice set to `auto`.

**Prerequisites:**
- App running locally; DevTools console open; Debug enabled

**Test Steps:**
[x] 125.1 Ensure Camera Enabled is unchecked. Click Start to initiate a session.  
   - Expected: Console shows a `session.update:send` log with `tools: []`, `tool_choice: 'auto'`, and instructions mentioning that camera is currently unavailable.  
[x] 125.2 Check Camera Enabled and grant permission.  
   - Expected: A subsequent `session.update:send` log lists `tools: ['capture_camera']`, `tool_choice: 'auto'`, and instructions mentioning that image capture is available.  
[x] 125.3 Uncheck Camera Enabled.  
   - Expected: Live preview stops; future session updates remove the tool from configuration.
### SACC-122: Structured Logging Redaction
`Status`: PASSED
*Tests*: REQ-112,REQ-107 

**Test Objective:**
Confirm that structured logs never expose API tokens or raw SDP, and that token/SDP summaries are used instead; verify capture timing/size summaries appear when Debug is enabled.

**Prerequisites:**
- Repository available to the coding agent
- Ability to run the app and observe browser console
- Debug enabled in the UI

**Test Steps:**
[x] 122.1 Inspect `frontend/src/services/realtimeLogger.ts` for `redactToken()` and `sdpSummary()` implementations.  
   - Expected: Token logs show length-only summaries; SDP logs show length/hash summaries, not raw contents.  
[x] 122.2 Inspect `frontend/src/services/realtimeClient.ts` for use of the above helpers when logging token fetch and SDP exchange.  
   - Expected: `token:fetch:ok` uses `redactToken()`; SDP logs use `sdpSummary()`; `session.update:send` omits sensitive values.  
[x] 122.3 Run the app and start a session.  
   - Expected: Console logs confirm summaries for token/SDP; no raw secrets are printed.  
[x] 122.4 Perform a debug capture.  
   - Expected: Console shows capture timing and approximate byte length in an info log; no image data is dumped.
### UACC-126: Gesture and Browser Support
`Status`: PASSED
*Tests*: REQ-106 

**Test Objective:**
Validate that starting the session requires a user gesture and that core camera features function on latest Chrome and Safari.

**Prerequisites:**
- Access to latest Chrome and Safari on test machine

**Test Steps:**
[x] 126.1 Load the Realtime Voice page without clicking Start.  
   - Expected: No remote audio plays until Start is clicked (user gesture requirement).  
[x] 126.2 Click Start to initiate the session.  
   - Expected: Remote audio can play; the session is established.  
[x] 126.3 In Chrome, enable Camera and grant permission.  
   - Expected: Live preview renders; debug capture works.  
[x] 126.4 Repeat step 3 in Safari.  
   - Expected: Live preview renders; debug capture works.
<!-- ReSpecT v0.1.0 -->