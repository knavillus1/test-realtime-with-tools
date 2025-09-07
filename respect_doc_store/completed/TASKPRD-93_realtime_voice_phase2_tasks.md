# TASKPRD-93: Realtime Voice Phase 2 Tasks
`Status`: COMPLETED
*Parent*: PRD-74: Realtime Voice Phase 2 — True Realtime (WebRTC), Themes, Turn Detection  

## Workspace Scope
- Root: `/Users/kevinsullivan/code/test-app`
- In scope: `frontend/`, `backend/`, `packages/realtime-client/`, `packages/realtime-server/`, and referenced guidance under `respect_doc_store/guidance/`
- Target environment: Chrome (current stable) on macOS

## Pre-Development Project Tree
```text
<root>
  backend/
    app.py
    requirements.txt
    routes/
      realtime.py               # Token mint endpoint (POST /api/realtime/token)
  frontend/
    index.html
    vite.config.ts              # Dev proxy /api -> Flask
    src/
      main.tsx                  # Redirects / -> /voice; renders VoiceDemo
      VoiceDemo.tsx             # Current demo UI (minimal)
      state/ui_prefs.ts         # LocalStorage v1 namespace
      ui/DebugPanel.tsx         # Debug panel (no transcripts)
      config/voice_options.json # Bundled voices
  packages/
    realtime-client/
      src/
        index.ts
        webrtc.ts               # WebRTC client (POST token, SDP exchange)
        audio.ts
    realtime-server/
      realtime_server/token.py  # Ephemeral token mint to OpenAI
  respect_doc_store/
    PRD-74_voice_realtime_phase2.md
    ASD-22_initial_scaffold.md
    guidance/
      ui_design.html
      updated_ui.md
      voice_style_guide.md
      openai_realtime.md
```

## Relevant Files
- `backend/routes/realtime.py` — Backend route for ephemeral token minting
- `packages/realtime-server/realtime_server/token.py` — Calls OpenAI Realtime sessions API
- `packages/realtime-client/src/webrtc.ts` — WebRTC client used by the UI
- `frontend/src/VoiceDemo.tsx` — Current UI; will evolve to match design
- `frontend/src/state/ui_prefs.ts` — LocalStorage utilities (to be upgraded to v2)
- `frontend/src/ui/DebugPanel.tsx` — Debug panel (no transcripts)
- `frontend/src/config/voice_options.json` — Bundled voice list (default voice)
- `frontend/index.html` — Frontend HTML shell
- `frontend/vite.config.ts` — Dev proxy and TS path alias
- `respect_doc_store/guidance/ui_design.html` — Source-of-truth UI
- `respect_doc_store/guidance/updated_ui.md` — Phase summary and constraints
- `respect_doc_store/guidance/voice_style_guide.md` — Persona/style guidance
- `respect_doc_store/guidance/openai_realtime.md` — Realtime background and patterns

### Proposed New Files
- `frontend/src/ui/SegmentedControl.tsx` — Segmented control with highlight animation
- `frontend/src/ui/TurnDetectionControls.tsx` — Normal/Semantic/Disabled controls
- `frontend/src/theme.css` — CSS variables and themes (default/sunset/seafoam)
- `frontend/src/pages/Voice.tsx` — Refactored UI matching `ui_design.html`
- `packages/realtime-client/src/session.ts` — Session update helpers (send session.update)

### Existing Files Modified
- `backend/routes/realtime.py` — Add GET /api/realtime/token; keep POST for compatibility
- `packages/realtime-client/src/webrtc.ts` — Expose session update hooks; robust error/retry
- `frontend/src/VoiceDemo.tsx` — Replace with production UI (or move to pages/Voice.tsx)
- `frontend/src/state/ui_prefs.ts` — Migrate namespace to `voice.ui.v2.*` and add new prefs
- `frontend/index.html` — Apply fonts and container per design; theme hook
- `frontend/src/main.tsx` — Ensure routes `/voice` and `/` resolve to voice UI

## Implementation Tasks

### TASK-94: Backend ephemeral token endpoint (GET) + compatibility
`Status`: COMPLETED
[x] 94.1 Review backend routes and token helper   
[x] 94.2 Add GET /api/realtime/token with params and TTL clamp   
[x] 94.3 Normalize response for GET and POST to { token, model, expires_at?, id? }   
[x] 94.4 Keep POST handler working; unify logic and errors   
[x] 94.5 Add simple smoke test for GET/POST paths   
*Implements*: REQ-82  
*Description*: Expose `GET /api/realtime/token` that returns a short-lived client token for WebRTC to OpenAI Realtime. Accept optional `voice`, `style`, and `ttl` parameters. Maintain current POST handler for backward compatibility while making GET the primary path. Normalize response to `{ token, model, expires_at?, id? }`.  
*Acceptance Criteria*:
- Calling `GET /api/realtime/token` returns 200 with `{ token: <string> }` within 100ms (local dev)  
- No API keys exposed to the browser; 503/502 errors handled with generic messages  
- TTL clamped to < 60s; defaults applied when missing  
- POST continues working for existing client; both methods covered by a simple smoke test  
*Reference*:  
- `respect_doc_store/guidance/openai_realtime.md`
### TASK-95: WebRTC realtime integration (full-duplex) in client
`Status`: COMPLETED
[x] 95.1 Verify mic permission handling and friendly errors   
[x] 95.2 Confirm token fetch flow and error surface   
[x] 95.3 Establish RTCPeerConnection and single auto-retry on failure   
[x] 95.4 Attach remote audio sink and play output   
[x] 95.5 Validate clean start/stop lifecycle without leaks   
*Implements*: REQ-81  
*Description*: Finalize WebRTC integration using `@realtime-client/webrtc`: request mic, attach local track, create offer, exchange SDP with Realtime, render remote audio. Provide stable lifecycle (start/stop), a single auto-retry on transient failure, and friendly error messages.  
*Acceptance Criteria*:
- Clicking Start connects and plays remote audio; Stop tears down cleanly with no leaks  
- Auto-retry triggers once on `failed`/`disconnected` then stabilizes or surfaces error  
- Remote audio plays via hidden `<audio>` or provided element  
- Works in Chrome on macOS per PRD acceptance environment  
*Reference*:  
- `respect_doc_store/guidance/openai_realtime.md`
### TASK-96: UI parity and routing per `ui_design.html`
`Status`: COMPLETED
[x] 96.1 Add base theme tokens and Inter font hookup   
[x] 96.2 Scaffold `Voice` page and ensure `/` and `/voice` route to it   
[x] 96.3 Implement segmented control with highlight animation   
[x] 96.4 Wire aria labels and global hotkeys   
*Implements*: REQ-83, REQ-91, REQ-90  
*Description*: Build the UI to exactly match `ui_design.html` including layout, card styling, segmented control animation, and typography. Ensure `/voice` renders the voice UI and `/` renders or redirects to the same view. Add aria labels and hotkeys (Space for Start/Stop; Cmd/Ctrl+M for Mute/Unmute).  
*Acceptance Criteria*:
- Visual review shows pixel parity with `ui_design.html`  
- Segmented control animation matches the reference  
- `/` and `/voice` both load the voice UI without 404  
- Aria labels present on interactive controls; hotkeys operate globally when not typing  
*Reference*:  
- `respect_doc_store/guidance/ui_design.html`  
- `respect_doc_store/guidance/updated_ui.md`
### TASK-97: Theme switcher (Aurora/default, Sunset, Seafoam) + persistence
`Status`: COMPLETED
[x] 97.1 Add theme tokens and `data-theme` support   
[x] 97.2 Implement 3-option switcher in Voice page   
[x] 97.3 Persist/restore under `voice.ui.v2.theme`   
*Implements*: REQ-84, REQ-88  
*Description*: Implement a 3-option theme switcher wired to CSS variables with `data-theme` on the root. Persist selection in `localStorage` under `voice.ui.v2.theme` and restore on load.  
*Acceptance Criteria*:
- Switching theme updates tokens live; reload restores last selection  
- `localStorage` key `voice.ui.v2.theme` is set and read  
- No visual regressions across themes; matches tokens from `ui_design.html`  
*Reference*:  
- `respect_doc_store/guidance/ui_design.html`
### TASK-98: Automatic turn detection controls + session updates
`Status`: COMPLETED
[x] 98.1 Build TurnDetectionControls with Normal/Semantic/Disabled   
[x] 98.2 Persist values under `voice.ui.v2.*`   
[x] 98.3 Send `session.update` payloads on change without reconnect   
*Implements*: REQ-85, REQ-88  
*Description*: Add controls for Normal (threshold, prefixMs, silenceMs), Semantic (eagerness), and Disabled. Persist values under `voice.ui.v2.*` and apply changes to the active session via `session.update` without reconnecting when supported, with graceful fallback otherwise.  
*Acceptance Criteria*:
- Toggling mode/values sends a `session.update` payload reflecting the UI model  
- Values persist and reapply on reconnect  
- Disabled mode prevents auto turn behavior (manual control only)  
*Reference*:  
- `respect_doc_store/guidance/openai_realtime.md`  
- `respect_doc_store/guidance/updated_ui.md`
### TASK-99: Voice selection and style instructions; debug panel; persistence
`Status`: COMPLETED
[x] 99.1 Load voices from bundled JSON with default “Marin”   
[x] 99.2 Add instructions textarea; persist to `voice.ui.v2.styleText`   
[x] 99.3 Apply voice/instructions via `session.update` on change   
[x] 99.4 Toggleable Debug panel with no transcripts; migrate all prefs to v2   
*Implements*: REQ-86, REQ-87, REQ-89, REQ-88, REQ-92  
*Description*: Populate voice picker from bundled `frontend/src/config/voice_options.json` with default “Marin”. Provide a multi-line text area for voice/persona instructions applied at start and via `session.update` when changed. Keep a toggleable Debug panel; ensure no transcripts are displayed or persisted. Migrate LocalStorage namespace to `voice.ui.v2.*` for all settings.  
*Acceptance Criteria*:
- Build includes the JSON; picker loads instantly with no network fetch  
- Editing instructions applies to the session and persists under `voice.ui.v2.styleText`  
- Debug panel toggles and contains no transcript data  
- All settings (voice, mode, thresholds, prefixMs, silenceMs, eagerness, debug, instructions, theme) persist and restore under `voice.ui.v2.*`  
- Manual verification passes in Chrome on macOS  
*Reference*:  
- `respect_doc_store/guidance/voice_style_guide.md`  
- `respect_doc_store/guidance/ui_design.html`
### TASK-100: Full layout and styling per UI prototype
`Status`: COMPLETED
[x] 100.1 Implement grid/container and card styles per prototype   
[x] 100.2 Apply Inter font and token-based theming (default/sunset/seafoam)   
[x] 100.3 Style controls and segmented control animation to match   
*Implements*: REQ-83, REQ-84  
*Description*: Implement all layout and styles to exactly reproduce the approved prototype in `ui_design.html`, including grid/container, card surface styling (glassmorphism, borders, shadows, radius), typography (Inter), controls (selects, ranges, inputs), and the segmented control highlight/animation. Integrate theme tokens so styles remain consistent across Aurora (default), Sunset, and Seafoam.  
*Acceptance Criteria*:
- Visual inspection in Chrome on macOS shows pixel-parity with `respect_doc_store/guidance/ui_design.html` across default and narrow layouts (<= 920px breakpoint)  
- Typography, spacing, radii, borders, shadows, and hover/focus states match the prototype  
- Segmented control highlight animation timing and travel match the prototype  
- Theme tokens (`default`, `sunset`, `seafoam`) apply consistently with no regressions when toggled  
- Fonts (Inter) load and render as specified; no unintended FOUT/FOIT in dev  
*Reference*:  
- `respect_doc_store/guidance/ui_design.html`