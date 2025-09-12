# TASKPRD-115: Camera-Enabled Realtime Tasks
`Status`: COMPLETED
*Parent*: PRD-102: Camera-Enabled Realtime Voice Agent  

## Workspace Scope
- Root: Repository root (current project)
- Backend: Reuse existing ephemeral token issuance endpoint (no change expected)
- Frontend scope: `frontend/src/routes`, `frontend/src/services`, `frontend/src/components`, `frontend/src/tools`

## Pre-Development Project Tree
./frontend  
./frontend/src  
./frontend/src/components  
./frontend/src/routes  
./frontend/src/services  

./backend  
./backend/tests  
./backend/routes  
./backend/services  

## Relevant Files
[Existing files to reference during development, plus new files proposed for this feature.]

### Proposed New Files
- `frontend/src/tools/capture_camera.ts` - Browser tool to capture a PNG from the user’s camera (ImageCapture + canvas fallback)
- `frontend/src/components/CameraPanel.tsx` - Live preview video, Camera Enabled checkbox, and Most Recent Capture display
- `frontend/src/services/logging.ts` - Structured logging helpers with redactions for tokens/SDP

### Existing Files Modified
- `frontend/src/routes/RealtimeVoice.tsx` - Add controls and panel; wire camera state and events
- `frontend/src/services/realtimeClient.ts` - Gate tool exposure on opt-in; update agent instructions/toolChoice; add logging hooks

## Implementation Tasks

### TASK-116: Add Camera Enabled toggle and panel UI
`Status`: COMPLETED
[x] 116.1 Create `CameraPanel.tsx` with live `<video>` preview and capture placeholder   
[x] 116.2 Add Camera Enabled checkbox in `RealtimeVoice.tsx` and mount `CameraPanel`   
[x] 116.3 Manage camera stream lifecycle and permission state (start/stop, cleanup)   
[x] 116.4 Plumb `latestCapture` image prop to display Most Recent Capture beneath preview   
[x] 116.5 Minimal styles/layout adjacent to existing controls   
*Implements*: REQ-108,REQ-110,REQ-111  
*Description*: Add a Camera Enabled checkbox to `RealtimeVoice.tsx`. Render a `CameraPanel` showing a live `<video>` preview when enabled/permissioned and a Most Recent Capture image beneath the preview.  
*Acceptance Criteria*:
- Checkbox labeled “Camera Enabled” appears near Start/Mute/Stop  
- Live preview appears only when enabled and permission granted  
- Latest captured image renders beneath the preview  
*Reference*:
- `respect_doc_store/guidance/camera-enabled-realtime-agents-guidance.md`
### TASK-117: Implement `capture_camera` tool (browser)
`Status`: COMPLETED
[x] 117.1 Add `frontend/src/tools/capture_camera.ts` with ImageCapture + canvas fallback   
[x] 117.2 Implement downscale-to-width (≈640px) and return PNG data URL   
[x] 117.3 Expose typed `capture_camera` tool function with throttle hook-in points   
[x] 117.4 Export helper to update `latestCapture` in UI via callback   
*Implements*: REQ-109,REQ-110,REQ-111,REQ-113  
*Description*: Create `frontend/src/tools/capture_camera.ts` that exposes a `capture_camera` tool using `ImageCapture.grabFrame()` with canvas fallback, downscaling to ≈640px width and returning a PNG data URL.  
*Acceptance Criteria*:
- Tool callable from the agent when camera is enabled  
- Uses `ImageCapture` if available; otherwise canvas  
- Downscales to default width and returns PNG data URL  
- Updates “Most Recent Capture” in the UI after each capture  
*Reference*:
- `respect_doc_store/guidance/camera-enabled-realtime-agents-guidance.md`
### TASK-118: Gate tool registration and session wiring
`Status`: COMPLETED
[x] 118.1 Add camera-enabled flag and session config builder in `RealtimeVoiceClient`   
[x] 118.2 Send `session.update` with tools/instructions on toggle; `tool_choice = auto`   
[x] 118.3 Wire `RealtimeVoice.tsx` to call `setCameraEnabled()` on toggle   
[x] 118.4 Ensure disabling stops preview tracks via `CameraPanel` lifecycle   
*Implements*: REQ-109,REQ-105  
*Description*: Register the `capture_camera` tool only when the Camera Enabled toggle is true; remove/unregister and stop tracks when false. Ensure agent instructions mention image capture availability and `toolChoice` is `auto`.  
*Acceptance Criteria*:
- Tool appears in agent config only when enabled  
- Disabling removes tool and stops video tracks  
- Agent instructions updated; `toolChoice = "auto"`  
*Reference*:
- `respect_doc_store/guidance/camera-enabled-realtime-agents-guidance.md`
### TASK-119: Structured debug logging with redaction
`Status`: COMPLETED
[x] 119.1 Use existing `realtimeLogger` helper for redaction/summaries   
[x] 119.2 Log camera permission transitions and preview lifecycle in `CameraPanel`   
[x] 119.3 Add capture timing/size summaries in `capture_camera` (debug-gated)   
[x] 119.4 Log session.update sends with tools/instructions summaries   
*Implements*: REQ-112,REQ-107  
*Description*: Add a `logging.ts` helper and wire structured logs for permission state transitions, tool calls (args sans image data), capture timing/dimensions, and assistant responses. Ensure tokens/SDP never appear in logs; use redaction/summaries.  
*Acceptance Criteria*:
- Logs only emit when Debug is enabled  
- No secrets or raw SDP in logs  
- Capture timing and byte-length summaries recorded  
*Reference*:
- PRD-76 logging patterns (completed PRD)
### TASK-120: Permission and gesture handling
`Status`: COMPLETED
[x] 120.1 Ensure session start remains behind a user gesture (button)   
[x] 120.2 Show non-blocking notice on denied/unavailable permission in `CameraPanel`   
[x] 120.3 Gate tool exposure on both toggle and granted permission (disable when denied)   
[x] 120.4 Keep voice features working when camera denied/unavailable   
*Implements*: REQ-109,REQ-114,REQ-106  
*Description*: Handle permission denial gracefully and continue voice-only mode. Ensure session start remains behind a user gesture. Provide non-blocking notice when camera is unavailable/denied.  
*Acceptance Criteria*:
- Voice features continue when camera denied  
- Clear non-blocking notice is shown  
- Start remains user-gesture initiated (button)
### TASK-121: Throttling and capture quality controls
`Status`: COMPLETED
[x] 121.1 Add configurable default downscale width (≈640px) in `capture_camera`   
[x] 121.2 Implement throttle wrapper to enforce min interval (≥3000 ms)   
[x] 121.3 Expose helper for UI/agent wiring (throttled capture)   
*Implements*: REQ-113  
*Description*: Add a simple throttle guard and config for minimum capture interval (≥3000 ms) and default downscale width (≈640px).  
*Acceptance Criteria*:
- Throttle prevents captures more frequent than configured interval  
- Configurable default width applied before returning image  
- Verified reduced bandwidth/size in devtools

<!-- ReSpecT v0.1.0 -->