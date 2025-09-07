# PRD-49: Realtime Voice UI Update (Remove Hello World, Static Voices, Style Instructions)
`Status`: COMPLETED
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
`Status`: COMPLETED
`Implementing Tasks`: TASK-63 (COMPLETED)
`Covering Tests`: SACC-69 (PASSED)
*Pattern*: Capability  
*Statement*: The system SHALL remove the Hello‑World backend route (e.g., `GET /api/hello`) and all frontend references/pages that consume it, including related docs and tests.  
*Rationale*: Reduce dead code and align the UI with the realtime voice focus.  
*Fit*: Requests to `/api/hello` return 404; no UI elements or docs reference Hello‑World; repo search for `api/hello` yields no app code hits.  
*Priority*: Must
### REQ-54: Voice UI route and landing
`Status`: COMPLETED
`Implementing Tasks`: TASK-64 (COMPLETED)
`Covering Tests`: UACC-71 (PASSED)
*Pattern*: Interface contract  
*Statement*: The system SHALL serve the voice UI at `/voice`. The home route `/` SHALL render the voice UI or redirect to `/voice`.  
*Rationale*: Establish a single, predictable entry point for the demo.  
*Fit*: Visiting `/voice` loads the voice UI; visiting `/` shows the same view (or redirects) with no 404s.  
*Priority*: Must
### REQ-55: Style instructions input
`Status`: COMPLETED
`Implementing Tasks`: TASK-65 (COMPLETED)
`Covering Tests`: UACC-72 (PASSED)
*Pattern*: Capability  
*Statement*: The UI SHALL include a multi‑line text input for free‑form “style instructions” to be applied as system instructions for the voice chat.  
*Rationale*: Allows non‑developers to steer voice persona, tone, and cadence.  
*Fit*: When starting a session, the current style instructions are applied; changing the text either updates the live session (if supported) or takes effect on next Start; the value persists across reloads.  
*Priority*: Must
### REQ-56: Persist UI settings in localStorage
`Status`: COMPLETED
`Implementing Tasks`: TASK-66 (COMPLETED)
`Covering Tests`: UACC-72 (PASSED)
*Pattern*: State‑driven  
*Statement*: The system SHALL persist voice choice, turn detection mode and parameters, style instructions text, debug toggle state, and theme in `localStorage`.  
*Rationale*: Preserve user preferences across reloads for demo continuity.  
*Fit*: Reloading the page restores all settings exactly as last used; keys are namespaced (e.g., `voice.ui.v1.*`).  
*Priority*: Must
### REQ-57: Static voice list via bundled JSON
`Status`: COMPLETED
`Implementing Tasks`: TASK-67 (COMPLETED)
`Covering Tests`: SACC-70 (PASSED)
*Pattern*: Environmental  
*Statement*: The voice picker SHALL be populated from a bundled static JSON config imported at build time. No backend fetch SHALL be used. Default voice SHALL be `Marin`.  
*Rationale*: No server endpoint exists; a static list keeps the UI predictable.  
*Fit*: Building the frontend includes the JSON; at runtime, the picker loads instantly offline; repo search shows no network call to fetch voice options.  
*Priority*: Must
### REQ-58: Debug panel toggle; debug off by default
`Status`: COMPLETED
`Implementing Tasks`: TASK-68 (COMPLETED)
`Covering Tests`: UACC-73 (PASSED)
*Pattern*: Process  
*Statement*: The UI SHALL include a control to show/hide the debug panel. The default state SHALL be hidden on first load.  
*Rationale*: Keep the UI clean for demos while retaining diagnostics when needed.  
*Fit*: Toggling the control reveals/hides the debug panel; the state persists across reloads; no transcript text is shown anywhere.  
*Priority*: Must
### REQ-59: Single theme with future flexibility
`Status`: COMPLETED
`Implementing Tasks`: TASK-68 (COMPLETED)
`Covering Tests`: UACC-73 (PASSED)
*Pattern*: Architectural  
*Statement*: The UI SHALL ship with a single active theme and SHALL hide theme toggles, while retaining a CSS variable system that enables adding themes later without refactoring.  
*Rationale*: Avoids premature complexity but preserves flexibility.  
*Fit*: No theme selector is visible; styles are tokenized (CSS variables) and a second theme can be enabled by configuration without structural changes.  
*Priority*: Must
### REQ-60: No transcripts in UI
`Status`: COMPLETED
`Implementing Tasks`: TASK-68 (COMPLETED)
`Covering Tests`: UACC-73 (PASSED)
*Pattern*: Security/Privacy  
*Statement*: The UI SHALL NOT display or store transcripts or user/model content beyond ephemeral logs suitable for debugging.  
*Rationale*: Reduce privacy risk and scope; this phase focuses on audio controls and persona only.  
*Fit*: Manual review confirms no transcript UI; network and storage inspections show no persisted transcript data.  
*Priority*: Must
### REQ-61: Accessibility and hotkeys
`Status`: COMPLETED
`Implementing Tasks`: TASK-68 (COMPLETED)
`Covering Tests`: UACC-73 (PASSED)
*Pattern*: Interface contract  
*Statement*: The voice UI SHALL include accessible labels (aria) and maintain shortcuts: Space to Start/Stop and Cmd/Ctrl+M to Mute/Unmute.  
*Rationale*: Usability and parity with the prototype.  
*Fit*: Keyboard shortcuts operate as specified; aria labels present on interactive controls; basic screen‑reader navigation is coherent.  
*Priority*: Should
### REQ-53: Chrome‑first support
`Status`: COMPLETED
`Implementing Tasks`: TASK-64 (COMPLETED)
`Covering Tests`: UACC-71 (PASSED)
*Pattern*: Environmental  
*Statement*: The UI SHALL target Chrome (current stable) on macOS for acceptance.  
*Rationale*: Scope control consistent with prior phases.  
*Fit*: Manual verification on Chrome passes all UACCs; other browsers are best‑effort only.  
*Priority*: Must

## Acceptance Tests
### SACC-69: Verify Hello-World removal (no /api/hello refs)
`Status`: PASSED
*Tests*: REQ-52 

**Test Objective:**
Validate that the legacy Hello-World backend route and all frontend/docs references have been fully removed from the repository.

**Prerequisites:**
- Project workspace available locally.
- No servers need to be running.

**Test Steps:**
[x] 69.1 Run: rg -n -S "api/hello" -g "!respect_doc_store/**" .
   - Expected: No matches in application code, tests, or docs (excluding respect_doc_store).
[x] 69.2 Run: rg -n -S "/api/hello" backend/
   - Expected: No matches; backend does not define this route.
[x] 69.3 Run: test ! -f frontend/src/App.tsx && echo "OK: App.tsx not present"
   - Expected: Command prints "OK: App.tsx not present" (legacy file removed or retired).
[x] 69.4 Run: rg -n -S "api/hello" README.md scripts/
   - Expected: No matches in README or scripts.
### SACC-70: Static voices JSON imported; no network fetch
`Status`: PASSED
*Tests*: REQ-57 

**Test Objective:**
Confirm that voice options are sourced from a bundled JSON, the UI imports it, default voice is Marin, and there is no network fetch used to load voice options.

**Prerequisites:**
- Project workspace available locally.

**Test Steps:**
[x] 70.1 Run: rg -n -S "\"default\"\s*:\s*\"Marin\"" frontend/src/config/voice_options.json
   - Expected: At least one match confirming default voice is Marin.
[x] 70.2 Run: rg -n -S "voice_options\\.json" frontend/src
   - Expected: At least one TypeScript/TSX file imports the JSON config.
[x] 70.3 Run: rg -n -S "fetch\(|axios\\." frontend/src | rg -in "voice|voices|voice_options"
   - Expected: No matches indicating a network fetch is used to load voice options.
[x] 70.4 Run: rg -n -S "Marin" frontend/src
   - Expected: At least one reference consistent with using the default voice from config.
### UACC-71: Voice UI route at /voice; home shows voice
`Status`: PASSED
*Tests*: REQ-54,REQ-53 

**Test Objective:**
Verify that the voice UI loads at /voice and that the home route (/) renders the same view or redirects to /voice in Chrome on macOS.

**Prerequisites:**
- Dev environment ready (Node, Python).
- Backend and frontend dev servers started per README.
- Chrome (current stable) on macOS.

**Test Steps:**
[x] 71.1 Start backend and frontend dev servers and open the app URL.
   - Expected: App is reachable without errors.
[x] 71.2 Navigate to /voice in Chrome.
   - Expected: Voice UI loads with no 404; reloading on this path works.
[x] 71.3 Navigate to /.
   - Expected: The app renders the same voice view or redirects to /voice.
[x] 71.4 Sanity check controls (Start/Stop, Mute) are visible.
   - Expected: Core controls render without console errors.
### UACC-72: Style instructions applied and persisted
`Status`: PASSED
*Tests*: REQ-55,REQ-56 

**Test Objective:**
Validate that the style instructions text area exists, affects the session instructions, and persists across reloads using localStorage.

**Prerequisites:**
- Dev environment ready and app running locally.
- Chrome DevTools available to inspect localStorage.

**Test Steps:**
[x] 72.1 In the voice UI, enter "TEST_STYLE_123" in the style instructions text area.
   - Expected: The text area accepts input without errors.
[x] 72.2 Start a session.
   - Expected: Session uses the current style instructions (observable via logs or expected behavior; if not directly observable, proceed to persistence checks).
[x] 72.3 Reload the page.
   - Expected: The text area still shows "TEST_STYLE_123".
[x] 72.4 Open DevTools > Application > Local Storage and check key `voice.ui.v1.styleText`.
   - Expected: Key exists and equals "TEST_STYLE_123"; updating the text and starting a new session applies the new value.
### UACC-73: Debug toggle, single theme, no transcripts, a11y + hotkeys
`Status`: PASSED
*Tests*: REQ-58,REQ-59,REQ-60,REQ-61 

**Test Objective:**
Confirm the debug panel is hidden by default with a working toggle, no transcript UI or persisted transcripts exist, only a single theme is exposed, and accessibility labels and hotkeys are present.

**Prerequisites:**
- App running locally in Chrome.

**Test Steps:**
[x] 73.1 Load the voice UI; locate the Debug toggle; toggle it on and off.
   - Expected: Debug panel is hidden by default; reveals when toggled on and hides when toggled off; `voice.ui.v1.debug` updates accordingly.
[x] 73.2 Inspect the UI and storage/network.
   - Expected: No transcript text is visible; no transcript data stored in localStorage or persisted via network.
[x] 73.3 Check theming.
   - Expected: No theme selector is visible; a single consistent theme renders across views.
[x] 73.4 Test keyboard accessibility.
   - Expected: Space toggles Start/Stop; Cmd/Ctrl+M toggles Mute/Unmute; controls have appropriate aria-labels.
<!-- ReSpecT v0.1.0 -->

<!-- ReSpecT v0.1.0 -->