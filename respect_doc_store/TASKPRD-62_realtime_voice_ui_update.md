# TASKPRD-62: Realtime Voice UI Update Tasks
`Status`: ACTIVE
*Parent*: PRD-49: Realtime Voice UI Update (Remove Hello World, Static Voices, Style Instructions)  

## Workspace Scope
Root: `/Users/kevinsullivan/code/test-app`
- Frontend (React + Vite + TS) under `frontend/`
- Backend (Flask) under `backend/`
- Remove Hello‑World paths; consolidate around `/voice`
- Persist UI prefs in `localStorage`; voices via bundled JSON

## Pre-Development Project Tree
<root>
  backend/
    app.py                 # Flask app; currently exposes GET /api/hello
    routes/
      realtime.py          # Ephemeral token minting for Realtime API
  frontend/
    index.html             # Vite entry
    vite.config.ts         # Dev proxy /api -> Flask
    package.json           # React/Vite deps
    src/
      main.tsx             # Renders App + VoiceDemo
      App.tsx              # Hello‑World sample page (fetches /api/hello)
      VoiceDemo.tsx        # Basic realtime voice demo component
  scripts/
    verify.sh              # Mentions /api/hello
  startup.sh               # Dev orchestration (Vite + Flask)
  respect_doc_store/       # PRDs/ASDs and guidance (read-only)

## Relevant Files
- backend/app.py — Remove `GET /api/hello`; keep realtime blueprint.
- frontend/src/App.tsx — Legacy page consuming `/api/hello` (remove/retire).
- frontend/src/main.tsx — Make `/voice` primary; home renders or redirects.
- frontend/src/VoiceDemo.tsx — Extend with voice picker, style box, prefs, debug toggle.
- frontend/vite.config.ts — Confirm dev proxy; no backend voice fetch.
- frontend/index.html — No transcripts UI; single-theme tokens.
- scripts/verify.sh — Drop `/api/hello` checks.
- README.md — Update references to `/voice` as entry point.

### Proposed New Files
- `frontend/src/config/voice_options.json` — Bundled voice list and defaults (default "Marin").
- `frontend/src/pages/VoicePage.tsx` — Voice UI container for route `/voice`.
- `frontend/src/ui/DebugPanel.tsx` — Collapsible debug panel (hidden by default).
- `frontend/src/state/ui_prefs.ts` — `localStorage` helpers (namespace `voice.ui.v1.*`).

### Existing Files Modified
- `backend/app.py` — Remove `/api/hello` route.
- `frontend/src/main.tsx` — Route `/voice`; home shows same view/redirects.
- `frontend/src/VoiceDemo.tsx` — Add voice picker, style instructions, prefs, hotkeys, aria.
- `frontend/index.html` — Ensure single theme tokens; no transcript UI.
- `README.md` — Point to `/voice`; remove Hello‑World mentions.
- `scripts/verify.sh` — Remove `/api/hello` checks.

## Implementation Tasks

### TASK-63: Remove Hello‑World backend and frontend
`Status`: NEW
*Implements*: REQ-52  
*Description*: Remove the legacy `GET /api/hello` Flask endpoint and all frontend code that references it, including docs and verification scripts.  
*Acceptance Criteria*:
- `backend/app.py` no longer defines `/api/hello`; hitting `/api/hello` returns 404.  
- `frontend/src/App.tsx` and any UI that fetches `/api/hello` is removed or retired.  
- `README.md` and `scripts/verify.sh` contain no references to `/api/hello`.  
- Repo search for `api/hello` yields no app code hits (`frontend/`, `backend/`, `scripts/`).  
*Reference*:
- `ASD-22` Architecture summary
- `respect_doc_store/guidance/updated_ui.md`
### TASK-64: Voice UI route and landing
`Status`: NEW
*Implements*: REQ-54, REQ-53  
*Description*: Expose the voice UI at `/voice` and make the home route `/` render the same view (or redirect to `/voice`). Keep dev‑server behavior consistent on direct navigation and reload.  
*Acceptance Criteria*:
- Visiting `/voice` loads the voice UI without 404s; reloading stays on the view.  
- Visiting `/` renders the voice UI or redirects to `/voice`.  
- No new backend endpoints are required.  
- Verified on Chrome (current stable) on macOS.  
*Reference*:
- `respect_doc_store/guidance/ui_design.html`
- `ASD-22` Architecture summary
### TASK-65: Style instructions input and wiring
`Status`: NEW
*Implements*: REQ-55  
*Description*: Add a multi‑line text area for free‑form "style instructions" and apply these as session‑level system instructions for the realtime voice client. Update live session on change if supported, or on next Start.  
*Acceptance Criteria*:
- Text area present near session controls with clear label and placeholder.  
- Starting a session applies the current style text to the session.  
- If runtime update is supported, changing text updates the active session; otherwise it takes effect on next Start.  
- Value persists across reloads (pairs with TASK‑PROVISIONAL4).  
*Reference*:
- `respect_doc_store/guidance/voice_style_guide.md`
- `respect_doc_store/guidance/ui_design.html`
### TASK-66: Persist UI settings in localStorage
`Status`: NEW
*Implements*: REQ-56  
*Description*: Persist key UI settings under a namespaced key in `localStorage`, restoring them on load. Include voice, turn mode and parameters, style text, debug toggle state, and theme.  
*Acceptance Criteria*:
- Namespace `voice.ui.v1.*` used for: `voice`, `mode`, `threshold`, `prefixMs`, `silenceMs`, `eagerness`, `styleText`, `debug`, `theme`.  
- Reloading the app restores all settings exactly.  
- No server‑side storage or network calls are introduced.  
*Reference*:
- `respect_doc_store/guidance/ui_design.html`
### TASK-67: Static voice list via bundled JSON
`Status`: NEW
*Implements*: REQ-57  
*Description*: Provide a static, bundled JSON config for voice options, imported at build time. Add a UI picker bound to the session’s voice. Default voice is `Marin`.  
*Acceptance Criteria*:
- `frontend/src/config/voice_options.json` created and imported by the UI.  
- Voice picker populates from JSON; default selection is `Marin`.  
- No network fetch is used to obtain the voice list.  
- Selected voice is persisted via TASK‑PROVISIONAL4 and applied to the session.  
*Reference*:
- `respect_doc_store/guidance/voice_style_guide.md`
### TASK-68: Debug toggle, single theme, no transcripts, a11y + hotkeys
`Status`: NEW
*Implements*: REQ-58, REQ-59, REQ-60, REQ-61  
*Description*: Add a toggle to show/hide a debug panel (hidden by default). Ensure no transcripts are shown or stored. Keep a single active theme while retaining a CSS variable/token system for future themes. Add accessible labels and keyboard shortcuts (Space for Start/Stop, Cmd/Ctrl+M for Mute/Unmute).  
*Acceptance Criteria*:
- Debug panel is hidden on first load; toggle reveals/hides it; state persists.  
- No transcript UI exists; no transcript data is persisted.  
- CSS variables/tokens present; only one visible theme; no UI theme switcher.  
- Buttons and interactive controls have aria labels; Space and Cmd/Ctrl+M shortcuts operate as specified.  
*Reference*:
- `respect_doc_store/guidance/ui_design.html`

<!-- ReSpecT v0.1.0 -->