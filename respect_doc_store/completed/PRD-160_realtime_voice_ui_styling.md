# PRD-160: Realtime Voice UI Styling and Layout (Ableton-style)
`Status`: COMPLETED
`Referenced by`: TASKPRD-174
## Overview
Requirements to style and structure the Realtime Voice route to match the provided Ableton‑style prototype. Implement styles for components that already exist; add lightweight placeholders for new areas as necessary without expanding backend scope.

## Technical Considerations
- Frontend: React + Vite + TypeScript
- Styling: Global CSS variables with `html[data-theme]` and a dedicated stylesheet imported by the Realtime Voice route
- Theming: Three themes `ableton`, `neon`, `slate` toggled by setting `data-theme` on `document.documentElement` and persisted in `localStorage`
- Icons: Inline SVGs as in the reference design or existing icon set if present
- Accessibility: Keyboard focus states, aria-live for transcript, labeled controls

## Workspace Scope
- Project Root: `frontend/`
- Primary Route: `frontend/src/routes/RealtimeVoice.tsx`
- Related Components: `frontend/src/components/CameraPanel.tsx`, `frontend/src/components/ConversationBox.tsx`
- Related Services: `frontend/src/services/realtimeClient.ts`, `frontend/src/services/dcRouter.ts`, `frontend/src/services/sessionConfig.ts`
- New Assets: `frontend/src/styles/realtime-voice.css` (stylesheet for the route)
- Out of Scope: Backend changes; persistence; production deployment; non‑realtime features

## Reference Files
- Guidance: `respect_doc_store/guidance/prd-instructions.md` — PRD focus and constraints
- Design: `respect_doc_store/guidance/design.html` — target visual and interaction design
- Active ASD: `ASD-159` — current architecture summary context
- Prior PRDs: `PRD-30`, `PRD-57`, `PRD-76`, `PRD-102`, `PRD-128` — relevant history of the realtime voice feature set

## Architecture

### ADR-161: Styling and Theming Architecture for Realtime Voice
`Status`: ACTIVE
*Context and Problem Statement*: The Realtime Voice UI needs a cohesive, themeable layout that matches the provided Ableton‑style prototype while minimizing new dependencies and keeping implementation straightforward for a small codebase.

*Decision Drivers*:
- Maintainability with minimal external styling dependencies
- Simple, explicit theming via CSS variables
- Compatibility with existing React + Vite + TS setup
- Accessibility and responsive behavior baked into styles

*Considered Options*:
1. Global stylesheet with CSS variables and BEM‑style class names
2. Tailwind CSS utility framework (introduces new dependency and config)
3. CSS‑in‑JS (styled‑components/emotion) (introduces runtime and patterns not used elsewhere)

*Decision Outcome*: Choose Option 1 — Global stylesheet with CSS variables and BEM‑style classes, theme switching via `html[data-theme]`.

*Rationale*: Keeps dependencies minimal, aligns with the design reference (which uses CSS variables), and is easy to reason about in a Vite + React project.

*Positive Consequences*:
- Clear separation of concerns; easy theme overrides
- Low runtime overhead; good dev ergonomics

*Negative Consequences*:
- Requires careful class naming and organization
- Some duplication vs. utility‑first approaches

*Implementation Notes*:
- Add `frontend/src/styles/realtime-voice.css` and import it in `RealtimeVoice.tsx`
- Manage theme via a small helper that reads/writes `localStorage` and sets `document.documentElement.dataset.theme`
- Map UI structure and classes to the design: topbar, sidebar, panels, camera grid, transcript, meters

## Requirements
### REQ-167: Topbar controls and brand
`Status`: COMPLETED
`Implementing Tasks`: TASK-176 (COMPLETED)
`Covering Tests`: SACC-181 (PASSED)
*Pattern*: Event-driven
*Statement*: WHEN a user visits `/realtime-voice`, THEN the page SHALL render a sticky top bar with a brand label "Realtime Voice", Start, Stop, and Mute buttons, and a Theme selector matching the design.
*Rationale*: Provides primary transport controls and quick theming as per reference.
*Fit*: Buttons with inline SVG icons; `.btn.primary` for Start, `.btn.warn` for Stop; Mute toggles visual "Muted" state when active; a `<select>` offers `ableton|neon|slate`.
*Priority*: Must
### REQ-168: Camera enabled and Debug toggles
`Status`: COMPLETED
`Implementing Tasks`: TASK-176 (COMPLETED)
`Covering Tests`: SACC-183 (PASSED)
*Pattern*: State-driven
*Statement*: WHILE on the route, THEN the UI SHALL render two labeled toggles: "Camera Enabled" and "Debug" that map to existing behavior.
*Rationale*: Aligns with current feature flags and design.
*Fit*: Uses checkbox inputs with labels; toggling Camera integrates with existing `CameraPanel`/client; Debug affects logging/UI where already supported.
*Priority*: Must
### REQ-169: Two-column layout with sidebar
`Status`: COMPLETED
`Implementing Tasks`: TASK-177 (COMPLETED)
`Covering Tests`: SACC-182 (PASSED)
*Pattern*: State-driven
*Statement*: WHILE viewport width ≥ 960px, THEN the layout SHALL present a sidebar navigator and a main content column per the design; BELOW 960px it SHALL collapse to a single column.
*Rationale*: Matches responsive behavior in the prototype.
*Fit*: Grid with `grid-template-columns: 280px 1fr` on desktop; switches to single column via media query at 960px.
*Priority*: Must
### REQ-170: Controls panel with session status
`Status`: COMPLETED
`Implementing Tasks`: TASK-178 (COMPLETED)
`Covering Tests`: SACC-182 (PASSED)
*Pattern*: Event-driven
*Statement*: WHEN session state changes (idle/connecting/running/error), THEN the Controls panel SHALL display the current session and the selected theme name.
*Rationale*: Offers immediate session feedback; mirrors design.
*Fit*: `#sessionState` and `#themeName` reflect values from the route/component state.
*Priority*: Must
### REQ-171: Camera panel (live + capture)
`Status`: COMPLETED
`Implementing Tasks`: TASK-179 (COMPLETED)
`Covering Tests`: SACC-183 (PASSED)
*Pattern*: Event-driven
*Statement*: WHEN camera is enabled, THEN the UI SHALL show a live preview and provide Capture/Throttled buttons; the Most Recent Capture panel SHALL display the latest still with Clear and Download options.
*Rationale*: Supports optional camera tool and demo workflow from prior PRDs.
*Fit*: Integrates with existing `CameraPanel` or route‑level handlers; acceptable to stub capture functionality if unavailable, but UI must match design.
*Priority*: Must
### REQ-172: Transcript panel with composer
`Status`: COMPLETED
`Implementing Tasks`: TASK-178 (COMPLETED)
`Covering Tests`: SACC-183 (PASSED)
*Pattern*: Event-driven
*Statement*: WHEN a transcript line is appended, THEN the log SHALL update with timestamped entries and auto‑scroll; the composer SHALL submit on Append click or Ctrl/Cmd+Enter.
*Rationale*: Mirrors demo transcript behavior in design; useful for debugging.
*Fit*: `aria-live="polite"` on the log; keyboard shortcut supported.
*Priority*: Should
### REQ-173: Meter panels (Mic, Connection, Tokens)
`Status`: COMPLETED
`Implementing Tasks`: TASK-180 (COMPLETED)
`Covering Tests`: SACC-183 (PASSED)
*Pattern*: State-driven
*Statement*: WHILE the app is running, THEN the meters section SHALL display mic level, connection state with latency, and a token usage indicator.
*Rationale*: Provides at‑a‑glance feedback per design.
*Fit*: Real mic visualization may use existing audio context if present; otherwise, placeholder/faux updates are acceptable for first pass.
*Priority*: Should
### REQ-162: Theme switching and persistence
`Status`: COMPLETED
`Implementing Tasks`: TASK-175 (COMPLETED),TASK-176 (COMPLETED)
`Covering Tests`: SACC-181 (PASSED)
*Pattern*: State-driven
*Statement*: WHEN a user selects a theme, THEN the app SHALL update `html[data-theme]` immediately and persist the choice in `localStorage` to restore on next visit.
*Rationale*: Ensures consistent user experience.
*Fit*: Themes: `ableton`, `neon`, `slate`; CSS variables define palette per theme.
*Priority*: Must
### REQ-163: Styling system and stylesheet
`Status`: COMPLETED
`Implementing Tasks`: TASK-175 (COMPLETED)
`Covering Tests`: SACC-181 (PASSED)
*Pattern*: State-driven
*Statement*: WHILE rendering the route, THEN the app SHALL load a dedicated stylesheet that defines variables, layout, components (buttons, panels), and responsive rules to match the design.
*Rationale*: Centralized, maintainable styling for the route.
*Fit*: Create `frontend/src/styles/realtime-voice.css` and import in `RealtimeVoice.tsx`.
*Priority*: Must
### REQ-164: Accessibility and semantics
`Status`: COMPLETED
`Implementing Tasks`: TASK-178 (COMPLETED)
`Covering Tests`: SACC-183 (PASSED)
*Pattern*: Constraint
*Statement*: The UI SHALL provide descriptive labels, focusable controls, ARIA where appropriate, and maintain sufficient contrast as defined by the theme variables.
*Rationale*: Baseline accessibility and usability.
*Fit*: `aria-live` for transcript; labeled inputs; visible focus states; alt text for captures.
*Priority*: Must
### REQ-165: Non-functional constraints
`Status`: COMPLETED
`Implementing Tasks`: TASK-180 (COMPLETED)
`Covering Tests`: SACC-183 (PASSED)
*Pattern*: Constraint
*Statement*: The styling changes SHALL not introduce new backend dependencies, SHALL not block the render thread excessively, and SHALL avoid regressions in existing tests.
*Rationale*: Keep footprint light and preserve system stability.
*Fit*: Pure CSS/TS changes; adjust or add minimal tests only where necessary.
*Priority*: Must
### REQ-166: Out of scope (first pass)
`Status`: COMPLETED
*Pattern*: Constraint
*Statement*: The first pass SHALL not require production‑grade meter accuracy, full telemetry, or persistence of transcripts/captures beyond the page session.
*Rationale*: Focus on layout and styling parity with the design.
*Fit*: Placeholders acceptable for network latency and token meter; no server changes.
*Priority*: Must

## Acceptance Tests
### SACC-181: Styling + Theme System Validation
`Status`: PASSED
*Tests*: REQ-162,REQ-163,REQ-167 

**Test Objective:**
Validate presence of route stylesheet, correct import, and functional theme system with persistence, as well as topbar presence.

**Prerequisites:**
- Repo checked out; no build required for static checks

**Test Steps:**
[x] 181.1 Open `frontend/src/styles/realtime-voice.css` and verify CSS variables and classes exist (e.g., `.topbar`, `.btn`, `.wrap`, `.panel`).
   - Expected: File exists with theme variables and component classes.
[x] 181.2 Open `frontend/src/routes/RealtimeVoice.tsx` and verify `import '../styles/realtime-voice.css'` is present.
   - Expected: The route imports the stylesheet.
[x] 181.3 In `RealtimeVoice.tsx`, locate theme state and confirm it sets `document.documentElement.setAttribute('data-theme', theme)` and writes to `localStorage`.
   - Expected: Code sets `data-theme` and persists to `localStorage` on change.
[x] 181.4 Verify the topbar markup exists with class `topbar`, Start/Stop/Mute buttons using `.btn`, and a `<select class="theme-select">`.
   - Expected: Topbar structure matches design classes; options include ableton/neon/slate.
### SACC-182: Layout + Sidebar + Controls
`Status`: PASSED
*Tests*: REQ-169,REQ-170 

**Test Objective:**
Confirm two-column layout structure and controls panel reflect session and theme state.

**Prerequisites:**
- Repo checked out; no build required for static checks

**Test Steps:**
[x] 182.1 Open `frontend/src/routes/RealtimeVoice.tsx` and verify markup includes `<div class="wrap">`, `<aside>…</aside>`, and `<main>`.
   - Expected: Two-column layout exists; `aside` contains `.nav` links.
[x] 182.2 Verify presence of a Controls section `<section class="panel">` with `id="sessionState"` and `id="themeName"` elements.
   - Expected: Controls panel shows session state and theme label.
[x] 182.3 Check session state transitions: `setSessionState('connecting'|'running'|'error'|'idle')` within start/stop handlers.
   - Expected: Code updates session state appropriately.
[x] 182.4 Confirm responsive rule for `@media (max-width: 960px)` in `realtime-voice.css` adjusts `.wrap` to single column.
   - Expected: CSS includes media query for responsive collapse.
### SACC-183: Camera + Transcript + Meters
`Status`: PASSED
*Tests*: REQ-168,REQ-171,REQ-172,REQ-173,REQ-165,REQ-164 

**Test Objective:**
Validate camera capture workflow, transcript composer and log behavior, meters placeholders, and accessibility semantics.

**Prerequisites:**
- Repo checked out; no build required for static checks

**Test Steps:**
[x] 183.1 In `RealtimeVoice.tsx`, verify `CameraPanel` is rendered inside the Camera section and `onSourceAvailable` stores a source ref.
   - Expected: `cameraSourceRef` is assigned and used for captures.
[x] 183.2 Verify camera footer buttons: "Capture Still", "Capture Throttled", "Clear", and a conditional "Download" link when `latestCapture` exists.
   - Expected: Buttons call `capture_camera`/`createThrottledCapture` and update `latestCapture`.
[x] 183.3 Verify transcript components `TranscriptLog` and `Composer` exist, `.log` has `aria-live="polite"`, and composer supports Ctrl/Cmd+Enter.
   - Expected: Appends new lines, auto-scrolls, and uses accessible labels.
[x] 183.4 Verify meters: mic bar uses Web Audio API RMS (or safe fallback), connection shows `connected/disconnected` and latency number, token bar width grows with appended characters.
   - Expected: Refs `micFillRef`/`tokFillRef` update widths; state updates `micDb`, `netState`, `latencyMs`.
[x] 183.5 Confirm no backend changes were introduced for styling feature (non-functional constraint).
   - Expected: No new or modified files under `backend/` related to this feature.
<!-- ReSpecT v0.1.0 -->