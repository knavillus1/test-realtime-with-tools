# PRD-49: Realtime Voice UI Update (Remove Hello World, Static Voices, Style Instructions)
`Status`: ACTIVE
`Referenced by`: TASKPRD-62
## Overview
Refactor the app’s UI to focus exclusively on the realtime voice demo. Remove the legacy Hello‑World scaffold (backend route and frontend page), make the voice experience first‑class at a dedicated route, and introduce a free‑text “style instructions” box applied as system‑level guidance for the voice chat. Persist key UI settings in localStorage. Use a static, build‑time JSON config for the list of available voices. Provide a toggle to show/hide the debug panel. Ship a single theme for now but keep the theme system flexible for future expansion.

## Technical Considerations
- Frameworks: React + Vite + TypeScript (frontend); Flask (backend) retained from prior phases.
- Routing: Voice UI accessible at `/voice`. The default landing route may host the voice UI or redirect to `/voice` (see ADRs).
- Realtime integration: Reuse existing Realtime flow and token endpoint from PRD‑23; no new backend endpoints are introduced.
- Configuration: Static JSON file (imported at build time) supplies voice options and defaults; no server‑side voice list endpoint.
- Persistence: Use `localStorage` to persist selected voice, turn mode and parameters, style instructions text, debug toggle state, and theme.
- Debugging: Debug panel present but hidden by default; surfaced via an in‑UI toggle. No transcripts in UI.
- Theming: Keep CSS variables/tokens modular; ship one theme and hide theme switches in UI.
- Target: Chrome (current stable) on macOS.

## Workspace Scope
- Project root: `/Users/kevinsullivan/code/test-app`.
- In scope:
  - Remove the Hello‑World backend route (e.g., `GET /api/hello`) and any related code/tests/docs.
  - Remove the Hello‑World frontend components/pages and any references in navigation.
  - Add/confirm a route for the voice UI at `/voice` and optionally make it the app’s default landing view.
  - Add a style‑instructions text area to the voice UI and apply its content as session‑level system instructions.
  - Persist UI settings in `localStorage` across reloads.
  - Source the voice list from a static JSON config in the frontend codebase.
  - Add a debug panel toggle; debug off by default; no transcripts displayed/stored.
  - Retain existing Realtime token minting and client logic from prior work (PRD‑23).
- Out of scope:
  - New backend endpoints for voices or transcripts.
  - Server‑side persistence of UI settings or transcripts.
  - Multi‑theme UI or complex theming controls.
  - Cross‑browser parity beyond Chrome.

## Reference Files
- `respect_doc_store/guidance/updated_ui.md` — UI update directive
- `respect_doc_store/guidance/ui_design.html` — Prototype UI, controls, and layout
- `respect_doc_store/guidance/voice_style_guide.md` — Voice/style control concepts and examples
- `ASD-22` — Current architecture summary (Flask + React/Vite)
- `PRD-23` — Realtime Voice Phase 1 (Full‑Duplex WebRTC)

## Architecture

### ADR-50: UI Consolidation and Route Strategy

**Context and Problem Statement**
The app still includes the legacy Hello‑World scaffold despite the product focus on realtime voice. We need to eliminate the legacy path, set a clear entry point for voice, and avoid fragmenting the UI.

**Decision Drivers**
- Focus: make realtime voice the primary experience.
- Simplicity: remove dead code and docs that no longer serve the demo.
- DX: predictable entry point for developers and demos.

**Considered Options**
1. Keep Hello‑World alongside voice (status quo).
2. Remove Hello‑World; make `/voice` the primary route; keep home (`/`) as a redirect to `/voice`.
3. Remove Hello‑World; keep `/voice` only; leave home route blank/404.

**Decision Outcome**
Chosen option: 2 — Remove Hello‑World entirely; expose the voice UI at `/voice` and make `/` render the same view or redirect to `/voice`.

**Rationale**
Minimizes cognitive overhead and ensures the demo opens where expected, without split navigation or dead links.

**Positive Consequences**
- Cleaner codebase and docs; one canonical demo route.
- Fewer moving parts to maintain.

**Negative Consequences**
- Loss of the simple backend “Hello” example for onboarding; mitigated by PRD‑1 history.

**Implementation Notes**
- Remove the `GET /api/hello` route and associated frontend code/tests.
- Configure frontend routing so `/` renders the voice view or redirects to `/voice`.
- Update startup/readme references to point to `/voice`.

### ADR-51: Configuration and Persistence (Static Voices + localStorage)

**Context and Problem Statement**
There is no backend endpoint for voice discovery. The UI must present a known, static set of voices and remember user choices across sessions.

**Decision Drivers**
- No server support for voice enumeration.
- Offline-friendly UI and predictable options.
- Minimal integration churn when voices are updated.

**Considered Options**
1. Fetch voices from backend at runtime (not available).
2. Import a static JSON file at build time (bundled in the frontend).
3. Fetch a static JSON from the `public/` folder at runtime.

**Decision Outcome**
Chosen option: 2 — Import a static JSON config at build time so the voice list is compiled into the bundle (no runtime fetch required).

**Rationale**
Removes runtime network dependency and ensures the UI functions without additional endpoints.

**Positive Consequences**
- Zero API coupling; immediate availability of defaults.
- Works offline and avoids cross-origin/network flakiness.

**Negative Consequences**
- Requires rebuild to update voices.

**Implementation Notes**
- Add `frontend/src/config/voice_options.json` with an explicit list and defaults, e.g.: `{"default":"Marin","voices":["Alloy","Ash","Ballad","Cedar","Coral","Echo","Marin","Sage","Shimmer","Verse"]}`.
- Persist settings with keys under a versioned namespace, e.g., `voice.ui.v1.{voice,mode,threshold,prefixMs,silenceMs,eagerness,styleText,debug,theme}`.
- Apply style instructions at session start; on change, update the active session if supported, or on next start.

## Requirements

### REQ-52: Remove Hello‑World backend and frontend
`Status`: NEW
`Implementing Tasks`: TASK-63 (NEW)
*Pattern*: Capability  
*Statement*: The system SHALL remove the Hello‑World backend route (e.g., `GET /api/hello`) and all frontend references/pages that consume it, including related docs and tests.  
*Rationale*: Reduce dead code and align the UI with the realtime voice focus.  
*Fit*: Requests to `/api/hello` return 404; no UI elements or docs reference Hello‑World; repo search for `api/hello` yields no app code hits.  
*Priority*: Must
### REQ-54: Voice UI route and landing
`Status`: NEW
`Implementing Tasks`: TASK-64 (NEW)
*Pattern*: Interface contract  
*Statement*: The system SHALL serve the voice UI at `/voice`. The home route `/` SHALL render the voice UI or redirect to `/voice`.  
*Rationale*: Establish a single, predictable entry point for the demo.  
*Fit*: Visiting `/voice` loads the voice UI; visiting `/` shows the same view (or redirects) with no 404s.  
*Priority*: Must
### REQ-55: Style instructions input
`Status`: NEW
`Implementing Tasks`: TASK-65 (NEW)
*Pattern*: Capability  
*Statement*: The UI SHALL include a multi‑line text input for free‑form “style instructions” to be applied as system instructions for the voice chat.  
*Rationale*: Allows non‑developers to steer voice persona, tone, and cadence.  
*Fit*: When starting a session, the current style instructions are applied; changing the text either updates the live session (if supported) or takes effect on next Start; the value persists across reloads.  
*Priority*: Must
### REQ-56: Persist UI settings in localStorage
`Status`: NEW
`Implementing Tasks`: TASK-66 (NEW)
*Pattern*: State‑driven  
*Statement*: The system SHALL persist voice choice, turn detection mode and parameters, style instructions text, debug toggle state, and theme in `localStorage`.  
*Rationale*: Preserve user preferences across reloads for demo continuity.  
*Fit*: Reloading the page restores all settings exactly as last used; keys are namespaced (e.g., `voice.ui.v1.*`).  
*Priority*: Must
### REQ-57: Static voice list via bundled JSON
`Status`: NEW
`Implementing Tasks`: TASK-67 (NEW)
*Pattern*: Environmental  
*Statement*: The voice picker SHALL be populated from a bundled static JSON config imported at build time. No backend fetch SHALL be used. Default voice SHALL be `Marin`.  
*Rationale*: No server endpoint exists; a static list keeps the UI predictable.  
*Fit*: Building the frontend includes the JSON; at runtime, the picker loads instantly offline; repo search shows no network call to fetch voice options.  
*Priority*: Must
### REQ-58: Debug panel toggle; debug off by default
`Status`: NEW
`Implementing Tasks`: TASK-68 (NEW)
*Pattern*: Process  
*Statement*: The UI SHALL include a control to show/hide the debug panel. The default state SHALL be hidden on first load.  
*Rationale*: Keep the UI clean for demos while retaining diagnostics when needed.  
*Fit*: Toggling the control reveals/hides the debug panel; the state persists across reloads; no transcript text is shown anywhere.  
*Priority*: Must
### REQ-59: Single theme with future flexibility
`Status`: NEW
`Implementing Tasks`: TASK-68 (NEW)
*Pattern*: Architectural  
*Statement*: The UI SHALL ship with a single active theme and SHALL hide theme toggles, while retaining a CSS variable system that enables adding themes later without refactoring.  
*Rationale*: Avoids premature complexity but preserves flexibility.  
*Fit*: No theme selector is visible; styles are tokenized (CSS variables) and a second theme can be enabled by configuration without structural changes.  
*Priority*: Must
### REQ-60: No transcripts in UI
`Status`: NEW
`Implementing Tasks`: TASK-68 (NEW)
*Pattern*: Security/Privacy  
*Statement*: The UI SHALL NOT display or store transcripts or user/model content beyond ephemeral logs suitable for debugging.  
*Rationale*: Reduce privacy risk and scope; this phase focuses on audio controls and persona only.  
*Fit*: Manual review confirms no transcript UI; network and storage inspections show no persisted transcript data.  
*Priority*: Must
### REQ-61: Accessibility and hotkeys
`Status`: NEW
`Implementing Tasks`: TASK-68 (NEW)
*Pattern*: Interface contract  
*Statement*: The voice UI SHALL include accessible labels (aria) and maintain shortcuts: Space to Start/Stop and Cmd/Ctrl+M to Mute/Unmute.  
*Rationale*: Usability and parity with the prototype.  
*Fit*: Keyboard shortcuts operate as specified; aria labels present on interactive controls; basic screen‑reader navigation is coherent.  
*Priority*: Should
### REQ-53: Chrome‑first support
`Status`: NEW
`Implementing Tasks`: TASK-64 (NEW)
*Pattern*: Environmental  
*Statement*: The UI SHALL target Chrome (current stable) on macOS for acceptance.  
*Rationale*: Scope control consistent with prior phases.  
*Fit*: Manual verification on Chrome passes all UACCs; other browsers are best‑effort only.  
*Priority*: Must   

<!-- ReSpecT v0.1.0 -->

<!-- ReSpecT v0.1.0 -->