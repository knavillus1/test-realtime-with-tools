# TASKPRD-174: Realtime Voice UI Styling Tasks
`Status`: COMPLETED
*Parent*: PRD-160: Realtime Voice UI Styling and Layout (Ableton-style)  

## Workspace Scope
- Frontend only: `frontend/`
- Primary focus: `frontend/src/routes/RealtimeVoice.tsx`
- Related: `frontend/src/components/CameraPanel.tsx`, `frontend/src/components/ConversationBox.tsx`, `frontend/src/services/realtimeClient.ts`

## Pre-Development Project Tree
```
frontend/
  src/
    routes/
      Hello.tsx
      RealtimeVoice.tsx
    components/
      CameraPanel.tsx
      ConversationBox.tsx
    services/
      dcRouter.ts
      realtimeClient.ts
      realtimeLogger.ts
      sessionConfig.ts
      types.ts
      tools/
        captureHandler.ts
    tools/
      capture_camera.ts
  index.html
  vite.config.ts
  package.json
```

## Relevant Files
- `respect_doc_store/guidance/design.html` — target layout/visual reference
- `frontend/src/routes/RealtimeVoice.tsx` — main route to style
- `frontend/src/components/CameraPanel.tsx` — camera UI integration point
- `frontend/src/components/ConversationBox.tsx` — transcript integration point
- `frontend/src/services/realtimeClient.ts` — start/stop/mute integration point

### Proposed New Files
- `frontend/src/styles/realtime-voice.css` — Route stylesheet with variables, layout, components, responsive rules

### Existing Files Modified
- `frontend/src/routes/RealtimeVoice.tsx` — Structure, classes, theme handling, wiring of controls
- `frontend/src/components/CameraPanel.tsx` — Optional prop/class adjustments for layout and capture UI
- `frontend/src/components/ConversationBox.tsx` — Optional class/ARIA adjustments for transcript semantics

## Implementation Tasks

### TASK-175: Add route stylesheet and theme system
`Status`: COMPLETED
# Content for TASK-175
**Status:** ACTIVE
**Name:** Add route stylesheet and theme system

---

### TASK-175: Add route stylesheet and theme system
`Status`: ACTIVE  
[x] 175.1 Create `frontend/src/styles/realtime-voice.css` with theme variables and base classes (topbar, btn, wrap, aside, panel, camera-grid, transcript, meters).   
[x] 175.2 Import stylesheet in `frontend/src/routes/RealtimeVoice.tsx`.   
[x] 175.3 Add a theme helper in the route: read from localStorage, set `document.documentElement.dataset.theme`, and persist changes.   
[x] 175.4 Initialize theme on mount (default `ableton`) and expose setter via component state for later tasks.   
*Implements*: REQ-163, REQ-162  
*Description*: Create `realtime-voice.css`, define CSS variables and theme variants (`ableton|neon|slate`), and import into `RealtimeVoice.tsx`. Add a tiny theme helper to set `html[data-theme]` and persist to `localStorage`.  
*Acceptance Criteria*:
- Stylesheet loads on `/realtime-voice` and applies without regressions  
- Switching theme updates `data-theme` and persists across reloads  
- Base variables and component classes exist for topbar, sidebar, panels, transcript, camera grid  
*Reference*:
- `respect_doc_store/guidance/design.html`
### TASK-176: Implement topbar controls and toggles
`Status`: COMPLETED
# Content for TASK-176
**Status:** ACTIVE
**Name:** Implement topbar controls and toggles

---

### TASK-176: Implement topbar controls and toggles
`Status`: ACTIVE  
[x] 176.1 Replace header area with `<header class="topbar">` structure and brand label.   
[x] 176.2 Group Start/Stop/Mute + Theme select inside `<div class="transport">` using `.btn` classes and add basic SVG icons.   
[x] 176.3 Group Camera Enabled and Debug toggles inside `<div class="toggles">` with `.switch` styling.   
[x] 176.4 Ensure handlers (start/stop/mute/theme/camera/debug) work and Mute reflects state text.   
*Implements*: REQ-167, REQ-162, REQ-168  
*Description*: Add topbar layout with brand, Start/Stop/Mute buttons, Theme `<select>`, and "Camera Enabled"/"Debug" toggles. Wire buttons to `realtimeClient` start/stop/mute handlers; bind toggles to existing camera/debug state.  
*Acceptance Criteria*:
- Start, Stop, Mute work as before; Mute toggles label/state  
- Theme selector shows three options and updates theme helper  
- Camera/Debug toggles reflect and change underlying state
### TASK-177: Sidebar and responsive two-column layout
`Status`: COMPLETED
# Content for TASK-177
**Status:** ACTIVE
**Name:** Sidebar and responsive two-column layout

---

### TASK-177: Sidebar and responsive two-column layout
`Status`: ACTIVE  
[x] 177.1 Introduce outer `<div class="wrap">` with two-column grid.   
[x] 177.2 Add `<aside>` with a Navigator heading and three focusable links (Session, Logs, Settings).   
[x] 177.3 Wrap remaining page content in `<main>` to form the right column.   
[x] 177.4 Verify responsiveness: two columns on desktop; single column below 960px.   
*Implements*: REQ-169  
*Description*: Add sidebar Navigator and grid layout that collapses under 960px. Ensure content panels adopt the design’s panel styling and spacing.  
*Acceptance Criteria*:
- Desktop: `280px` sidebar + main grid  
- Mobile (<960px): single-column stack  
- Navigational items styled and keyboard-focusable
### TASK-178: Controls and Transcript panels
`Status`: COMPLETED
# Content for TASK-178
**Status:** ACTIVE
**Name:** Controls and Transcript panels

---

### TASK-178: Controls and Transcript panels
`Status`: ACTIVE  
[x] 178.1 Add `sessionState` (idle|connecting|running|error) and update in start/stop/error paths.   
[x] 178.2 Render session state and theme label in the Controls panel.   
[x] 178.3 Implement transcript log rendering into `.transcript .log` with auto‑scroll on updates.   
[x] 178.4 Add composer input + Append button with Ctrl/Cmd+Enter shortcut to append a line.   
[x] 178.5 Ensure ARIA: `aria-live="polite"` on the log and labels for inputs/buttons.   
*Implements*: REQ-170, REQ-172, REQ-164  
*Description*: Add Controls panel showing session status and current theme; integrate transcript panel with an inline log and composer that supports Ctrl/Cmd+Enter. Provide `aria-live` and accessible labels.  
*Acceptance Criteria*:
- Session state updates on connect/run/stop/error  
- Transcript log appends and autoscrolls; composer submits via button and shortcut  
- Accessible labels and ARIA properties in place
### TASK-179: Camera panels and capture workflow
`Status`: COMPLETED
# Content for TASK-179
**Status:** ACTIVE
**Name:** Camera panels and capture workflow

---

### TASK-179: Camera panels and capture workflow
`Status`: ACTIVE  
[x] 179.1 Store camera source from `CameraPanel.onSourceAvailable` in a ref for capture.   
[x] 179.2 Add Camera footer buttons: Capture Still, Capture Throttled, Clear, and a Download link bound to latest capture.   
[x] 179.3 Wire buttons using `capture_camera` and `createThrottledCapture` to update `latestCapture`.   
[x] 179.4 Ensure graceful behavior when no camera/video is available.   
*Implements*: REQ-171  
*Description*: Add Camera section with Live Preview and Most Recent Capture. Hook to existing camera enable/disable, capture, clear, and download behaviors; where not available, provide safe placeholders.  
*Acceptance Criteria*:
- Live preview shows when enabled; stops cleanly  
- Capture/Throttled buttons update most recent capture and download link  
- Clear removes capture; labels reflect state
### TASK-180: Meters section (mic/connection/tokens)
`Status`: COMPLETED
# Content for TASK-180
**Status:** ACTIVE
**Name:** Meters section (mic/connection/tokens)

---

### TASK-180: Meters section (mic/connection/tokens)
`Status`: ACTIVE  
[x] 180.1 Implement mic level meter using Web Audio API RMS with requestAnimationFrame; start on session start, stop on session stop.   
[x] 180.2 Implement connection state + latency placeholder; update while running.   
[x] 180.3 Implement token demo bar that grows with appended transcript characters.   
[x] 180.4 Ensure graceful fallback if permissions or APIs are unavailable.   
*Implements*: REQ-173, REQ-165  
*Description*: Implement basic meters per design; integrate mic meter if feasible with existing audio context, otherwise add safe placeholder values. Show connection status/latency placeholder and token usage demo bar.  
*Acceptance Criteria*:
- Mic bar animates with input or placeholder  
- Connection meter shows state and latency label  
- Token bar progresses as transcript grows (demo)