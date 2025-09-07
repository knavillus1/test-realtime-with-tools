# TASKPRD-62: Realtime Voice UI Update Tasks
`Status`: COMPLETED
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
`Status`: COMPLETED
[x] 63.1 Remove backend route `/api/hello` from `backend/app.py`; ensure requests return 404.  
[x] 63.2 Remove frontend `App.tsx` and any code fetching `/api/hello`; adjust entry to avoid references.  
[x] 63.3 Update `README.md` and `scripts/verify.sh` to remove `/api/hello` references.  
[x] 63.4 Verify repo search finds no `api/hello` in `backend/`, `frontend/`, or `scripts/`.  
[x] 63.5 Run dev servers/build to confirm no errors and app loads.  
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
`Status`: COMPLETED
[x] 64.1 Redirect `/` to `/voice` and render the voice UI on `/voice`.  
[x] 64.2 Verify direct navigation and reload on `/voice` work without 404s (Vite SPA fallback).  
[x] 64.3 Update `README.md` to document `/voice` as the entry point.  
[x] 64.4 Sanity check repo for stray references to old landing.  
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
`Status`: COMPLETED
[x] 65.1 Add labeled multi-line text area near session controls with helpful placeholder.  
[x] 65.2 Thread style text into the realtime client so session start applies it.  
[x] 65.3 If supported, update active session instructions on change; otherwise applies on next Start.  
[x] 65.4 Persist value across reloads under `voice.ui.v1.styleText`.  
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
`Status`: COMPLETED
[x] 66.1 Add `frontend/src/state/ui_prefs.ts` with typed getters/setters under namespace `voice.ui.v1.*`.  
[x] 66.2 Wire `styleText` to use helpers (read on load, save on change).  
[x] 66.3 Define keys: `voice`, `mode`, `threshold`, `prefixMs`, `silenceMs`, `eagerness`, `styleText`, `debug`, `theme`.  
[x] 66.4 Confirm values round‑trip in `localStorage` (no network/storage beyond browser).  
*Implements*: REQ-56  
*Description*: Persist key UI settings under a namespaced key in `localStorage`, restoring them on load. Include voice, turn mode and parameters, style text, debug toggle state, and theme.  
*Acceptance Criteria*:
- Namespace `voice.ui.v1.*` used for: `voice`, `mode`, `threshold`, `prefixMs`, `silenceMs`, `eagerness`, `styleText`, `debug`, `theme`.  
- Reloading the app restores all settings exactly.  
- No server‑side storage or network calls are introduced.  
*Reference*:
- `respect_doc_store/guidance/ui_design.html`
### TASK-67: Static voice list via bundled JSON
`Status`: COMPLETED
[x] 67.1 Add `frontend/src/config/voice_options.json` with `default: "Marin"` and a short list.  
[x] 67.2 Import JSON in UI and render a voice `<select>` bound to session voice.  
[x] 67.3 Apply selected voice on session start; persist under `voice.ui.v1.voice`.  
[x] 67.4 Ensure no network fetch is used for voice list.  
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
`Status`: COMPLETED
[x] 68.1 Add `frontend/src/ui/DebugPanel.tsx` and a Toggle in the UI; default hidden; persist `voice.ui.v1.debug`.  
[x] 68.2 Ensure no transcript UI is present; verify no transcript storage code exists.  
[x] 68.3 Define basic CSS variables/tokens for a single theme (no theme switcher).  
[x] 68.4 Add aria-labels to controls; implement Space (Start/Stop) and Cmd/Ctrl+M (Mute/Unmute) hotkeys.  
*Implements*: REQ-58, REQ-59, REQ-60, REQ-61  
*Description*: Add a toggle to show/hide a debug panel (hidden by default). Ensure no transcripts are shown or stored. Keep a single active theme while retaining a CSS variable/token system for future themes. Add accessible labels and keyboard shortcuts (Space for Start/Stop, Cmd/Ctrl+M for Mute/Unmute).  
*Acceptance Criteria*:
- Debug panel is hidden on first load; toggle reveals/hides it; state persists.  
- No transcript UI exists; no transcript data is persisted.  
- CSS variables/tokens present; only one visible theme; no UI theme switcher.  
- Buttons and interactive controls have aria labels; Space and Cmd/Ctrl+M shortcuts operate as specified.  
*Reference*:
- `respect_doc_store/guidance/ui_design.html`