# PRD-74: Realtime Voice Phase 2 — True Realtime (WebRTC), Themes, Turn Detection
`Status`: COMPLETED
`Referenced by`: TASKPRD-93
## Overview
Deliver a true realtime voice experience using OpenAI’s Realtime API over WebRTC, replace the prior SSE-only demo flow, and complete the remaining UI controls for themes and automatic turn detection. The UI MUST exactly match the provided HTML design in layout, styling, and behavior.

## Technical Considerations
- Frameworks: React + Vite + TypeScript (frontend); Flask (backend).
- Realtime transport: WebRTC peer connection from browser to OpenAI Realtime API using server-minted ephemeral credentials; remote audio rendered via `<audio>` element.
- Session control: Send session.update messages to apply live changes (voice, instructions, turn detection params) without reconnecting when supported.
- Configuration: Voice options bundled at build time from static JSON; mapping UI labels to API-recognized voice identifiers.
- Persistence: `localStorage` with a versioned namespace for all UI settings (theme, voice, mode, thresholds, prefix/silence, eagerness, debug, instructions text).
- Accessibility: Aria labels and hotkeys (Space → Start/Stop, Cmd/Ctrl+M → Mute/Unmute).
- Target environment: Chrome (current stable) on macOS.

## Workspace Scope
- Project root: `/Users/kevinsullivan/code/test-app`.
- In scope:
  - Implement WebRTC-based Realtime integration: browser mic tracks → RTCPeerConnection → OpenAI Realtime; remote audio track playback.
  - Backend endpoint to mint ephemeral Realtime credentials for the browser (no API keys in the client).
  - UI parity with `respect_doc_store/guidance/ui_design.html` including segmented control animation and card styling.
  - Theme switcher (Aurora/default, Sunset, Seafoam) with persistence.
  - Automatic turn detection controls (Normal/Semantic/Disabled) wiring to Realtime session parameters.
  - Voice picker backed by bundled JSON; voice instructions text applied to the session.
  - Local persistence for all controls; debug panel toggle; no transcript UI.
- Out of scope:
  - Cross-browser parity beyond Chrome (best-effort only).
  - Server-side persistence of transcripts or user settings.
  - Backend voice enumeration endpoint (remain static JSON for this phase).

## Reference Files
- `respect_doc_store/guidance/updated_ui.md` — Phase summary; mandates exact UI match.
- `respect_doc_store/guidance/ui_design.html` — Source-of-truth layout, styles, and behavior.
- `respect_doc_store/guidance/voice_style_guide.md` — Voice selection and stylistic guidance.
- `respect_doc_store/guidance/openai_realtime.md` — Realtime background and streaming patterns.
- `ASD-22` — Current architecture (Flask + React/Vite) context.
- `PRD-23` — Realtime Voice Phase 1 (background: prior realtime work).

## Architecture

### ADR-75: Transport — WebRTC Realtime with Ephemeral Credentials
`Status`: REPLACED
**Context and Problem Statement**
Prior demos used the Responses API + SSE for downlink audio. We now need full-duplex, low-latency audio with barge-in and live parameter updates.

**Decision Drivers**
- Latency and interactivity suitable for live voice agents.
- Separation of concerns (server mints ephemeral credentials; no client secrets).
- Compatibility with OpenAI’s Realtime API capabilities.

**Considered Options**
1. Responses API + SSE (downlink-only)  
2. WebSocket bridging via backend (server as media proxy)  
3. WebRTC from browser directly to OpenAI Realtime with server-minted ephemeral token

**Decision Outcome**
Chosen option: 3 — WebRTC with ephemeral credentials minted by the backend.

**Rationale**
Provides lowest practical latency and full-duplex audio while keeping secrets off the client. Aligns with platform direction for production voice agents.

**Positive Consequences**
- True realtime mic uplink and remote audio downlink.
- Live session updates (voice, instructions, turn detection) without reconnects where supported.

**Negative Consequences**
- Additional handshake complexity (offer/answer and ephemeral token flow).

**Implementation Notes**
- Backend: `GET /api/realtime/token` returns a short-lived token for the browser.
- Frontend: create `RTCPeerConnection`, attach mic tracks, create offer, complete handshake with OpenAI Realtime using the ephemeral token; bind `ontrack` to `<audio>`.
- On settings change, send `session.update` via data channel/WebRTC to update session parameters.
### ADR-76: UI and Theme Strategy
`Status`: REPLACED
**Context and Problem Statement**
The UI must match the provided HTML exactly and expose multiple themes.

**Decision Drivers**
- Pixel parity with the approved design.
- Keep theming future-friendly with CSS variables.

**Considered Options**
1. Single theme (prior phase)  
2. Exposed multi-theme switcher with persisted choice

**Decision Outcome**
Chosen option: 2 — Three selectable themes: Aurora (default), Sunset, Seafoam.

**Rationale**
Directly aligns with design and demo goals while maintaining a clean token-based theming system.

**Implementation Notes**
- Theme IDs map to `data-theme` on `<body>`: `default`, `sunset`, `seafoam`.
- Persist selection in `localStorage` and restore on load.
### ADR-77: Automatic Turn Detection Mapping
`Status`: REPLACED
**Context and Problem Statement**
We must expose Normal, Semantic, and Disabled modes, with specific parameters, and wire them to the Realtime session.

**Decision Drivers**
- Clear UX for voice barge-in and cutoff behavior.
- Fine control over VAD-like parameters and semantic handoffs.

**Decision Outcome**
- Normal: threshold/prefixMs/silenceMs applied to session VAD parameters.
- Semantic: eagerness applied; engine selects cut-in heuristics.
- Disabled: turn detection off; manual control only.

**Implementation Notes**
- Send a `session.update` payload that mirrors the UI model:
  `{ mode: "normal"|"semantic"|"disabled", normal: { threshold, prefixMs, silenceMs }, semantic: { eagerness } }`.
- Persist values and reapply after reconnects.
### ADR-78: Voice Options and Instructions
`Status`: REPLACED
**Context and Problem Statement**
No backend endpoint lists voices; the UI must display a stable set and apply persona/style via instructions.

**Decision Outcome**
- Bundle `frontend/src/config/voice_options.json` with default voice “Marin”.
- Map UI labels (e.g., “Marin”) to API identifiers as needed (case/slug fixup).
- Apply voice and style instructions through `session.update` (and/or on start).

**Implementation Notes**
- Namespace persisted settings under `voice.ui.v2.*`.
- Use guidance from voice style addendum to craft default instructions.
### ADR-79: Routing and Page Entry
`Status`: REPLACED
**Decision Outcome**
- Keep the voice UI at `/voice`; `/` renders or redirects to the same view for a predictable entry point.
### ADR-80: Privacy and Debugging
`Status`: REPLACED
**Decision Outcome**
- No transcript UI. Provide a toggleable debug panel for ephemeral logs. Do not store content beyond transient logs in memory.

## Requirements
### REQ-81: WebRTC Realtime integration (full-duplex)
`Status`: COMPLETED
`Implementing Tasks`: TASK-95 (COMPLETED)
`Covering Tests`: UACC-101 (PASSED)
*Pattern*: Interface contract  
*Statement*: The system SHALL establish a WebRTC connection from the browser to OpenAI’s Realtime API using a backend-minted ephemeral credential, sending mic audio upstream and rendering remote audio downstream.  
*Rationale*: Achieve low-latency, interactive, true realtime voice.  
*Fit*: In Chrome on macOS, clicking Start connects and plays remote audio; mic input is sent; stopping tears down the connection cleanly without leaks.  
*Priority*: Must
### REQ-82: Ephemeral token endpoint
`Status`: COMPLETED
`Implementing Tasks`: TASK-94 (COMPLETED)
`Covering Tests`: UACC-105 (PASSED)
*Pattern*: Interface contract  
*Statement*: The backend SHALL expose `GET /api/realtime/token` that returns a short-lived credential for WebRTC connection to the Realtime API; no OpenAI API keys are exposed to the browser.  
*Rationale*: Security and best practices for client auth to third-party realtime services.  
*Fit*: Frontend successfully fetches a token prior to WebRTC handshake; token expiry < 1 minute; 401/500 paths handled gracefully.  
*Priority*: Must
### REQ-83: Exact UI parity with design
`Status`: COMPLETED
`Implementing Tasks`: TASK-100 (COMPLETED),TASK-96 (COMPLETED)
`Covering Tests`: UACC-106 (PASSED)
*Pattern*: Interface contract  
*Statement*: The UI style and layout SHALL exactly match `respect_doc_store/guidance/ui_design.html` in card styling, segmented control behavior, spacing, and typography.  
*Rationale*: Product consistency and demo quality.  
*Fit*: Visual review in Chrome shows pixel-parity; segmented highlight animation and control states match the reference.  
*Priority*: Must
### REQ-84: Theme switcher (Aurora, Sunset, Seafoam)
`Status`: COMPLETED
`Implementing Tasks`: TASK-100 (COMPLETED),TASK-97 (COMPLETED)
`Covering Tests`: UACC-107 (PASSED)
*Pattern*: Capability  
*Statement*: The UI SHALL provide a visible theme switcher with three options (Aurora/default, Sunset, Seafoam) and persist the selection in `localStorage`.  
*Rationale*: Complete the theme feature and align with design.  
*Fit*: Reloading restores the last selected theme; `data-theme` reflects the choice; key `voice.ui.v2.theme` set.  
*Priority*: Must
### REQ-85: Automatic turn detection (Normal/Semantic/Disabled)
`Status`: COMPLETED
`Implementing Tasks`: TASK-98 (COMPLETED)
`Covering Tests`: UACC-108 (PASSED)
*Pattern*: State-driven  
*Statement*: The UI SHALL expose three modes and parameters: Normal (threshold, prefixMs, silenceMs), Semantic (eagerness), and Disabled; changes SHALL be applied to the active Realtime session via `session.update`.  
*Rationale*: Control how the agent takes and yields turns.  
*Fit*: Toggling modes or values produces a `session.update` and affects turn behavior; values persist and reapply on reconnect.  
*Priority*: Must
### REQ-86: Voice picker from bundled JSON
`Status`: COMPLETED
`Implementing Tasks`: TASK-99 (COMPLETED)
`Covering Tests`: UACC-109 (PASSED)
*Pattern*: Environmental  
*Statement*: The voice picker SHALL be populated from `frontend/src/config/voice_options.json` imported at build time; default voice SHALL be “Marin”.  
*Rationale*: Stable options without server dependency.  
*Fit*: Build includes the JSON; on load the picker is populated instantly; no network fetch for voices.  
*Priority*: Must
### REQ-87: Voice instructions input and application
`Status`: COMPLETED
`Implementing Tasks`: TASK-99 (COMPLETED)
`Covering Tests`: UACC-110 (PASSED)
*Pattern*: Capability  
*Statement*: A multi-line text area SHALL capture style/persona instructions and apply them to the session at start and via `session.update` when changed.  
*Rationale*: Non-developer control over delivery style.  
*Fit*: Editing instructions updates session on change (or next start if required); persisted under `voice.ui.v2.styleText`.  
*Priority*: Must
### REQ-88: Persist all UI settings
`Status`: COMPLETED
`Implementing Tasks`: TASK-97 (COMPLETED),TASK-98 (COMPLETED),TASK-99 (COMPLETED)
`Covering Tests`: UACC-111 (PASSED)
*Pattern*: State-driven  
*Statement*: The system SHALL persist theme, voice, mode, thresholds, prefixMs, silenceMs, eagerness, debug toggle, and instructions text under `voice.ui.v2.*`.  
*Rationale*: Preserve user context across reloads.  
*Fit*: Reloading restores all values exactly; namespace/version matches `voice.ui.v2.*`.  
*Priority*: Must
### REQ-89: Debug panel toggle; no transcripts
`Status`: COMPLETED
`Implementing Tasks`: TASK-99 (COMPLETED)
`Covering Tests`: UACC-112 (PASSED)
*Pattern*: Process  
*Statement*: A debug panel SHALL be toggleable (hidden by default) and SHALL NOT display or persist transcripts.  
*Rationale*: Diagnostics without privacy risk.  
*Fit*: Toggle shows/hides logs; storage/network inspection confirms no transcript persistence.  
*Priority*: Must
### REQ-90: Accessibility and hotkeys
`Status`: COMPLETED
`Implementing Tasks`: TASK-96 (COMPLETED)
`Covering Tests`: UACC-102 (PASSED)
*Pattern*: Interface contract  
*Statement*: The UI SHALL include aria labels on interactive controls and support Space for Start/Stop and Cmd/Ctrl+M for Mute/Unmute.  
*Rationale*: Usability and parity with the prototype.  
*Fit*: Keyboard shortcuts work; aria attributes present; basic screen-reader navigation coherent.  
*Priority*: Should
### REQ-91: Routes
`Status`: COMPLETED
`Implementing Tasks`: TASK-96 (COMPLETED)
`Covering Tests`: UACC-103 (PASSED)
*Pattern*: Interface contract  
*Statement*: The voice UI SHALL be available at `/voice`; `/` SHALL render the voice view or redirect to `/voice`.  
*Rationale*: Predictable entry point.  
*Fit*: Navigating to either path loads the voice UI without 404s.  
*Priority*: Must
### REQ-92: Acceptance environment — Chrome on macOS
`Status`: COMPLETED
`Implementing Tasks`: TASK-99 (COMPLETED)
`Covering Tests`: UACC-104 (PASSED)
*Pattern*: Environmental  
*Statement*: Acceptance SHALL target Chrome (current stable) on macOS.  
*Rationale*: Scope control for consistent evaluation.  
*Fit*: Manual verification in Chrome passes all requirements.  
*Priority*: Must

## Acceptance Tests
### UACC-101: Realtime connection start/stop behaves correctly
`Status`: PASSED
*Tests*: REQ-81 

**Test Objective:**
Validate full-duplex WebRTC session start/stop with remote audio playback and clean teardown.

**Prerequisites:**
- App running with backend token endpoint configured
- Chrome (current stable) on macOS
- Microphone available; allow site mic permissions

**Test Steps:**
[x] 101.1 Open the voice UI at /voice in Chrome
   - Expected: UI loads without errors; Start button visible
[x] 101.2 Click Start and allow microphone when prompted
   - Expected: Permission granted; connection establishes within ~2s
[x] 101.3 Speak a short phrase
   - Expected: Remote audio responds promptly; audio element plays sound
[x] 101.4 Click Stop
   - Expected: Audio stops; connection tears down without console errors
### UACC-105: Ephemeral token endpoint returns secure short-lived token
`Status`: PASSED
*Tests*: REQ-82 

**Test Objective:**
Verify `GET /api/realtime/token` returns a short-lived token; no API keys exposed.

**Prerequisites:**
- Backend running and reachable by the frontend
- Chrome DevTools available

**Test Steps:**
[x] 105.1 Open the voice UI at /voice and open DevTools → Network
   - Expected: Network panel visible; preserve log enabled
[x] 105.2 Click Start to initiate a session
   - Expected: A request to /api/realtime/token (GET) appears
[x] 105.3 Select the request and inspect Response
   - Expected: JSON contains `{ token: <string> }` and optional `model`, `expires_at?`
[x] 105.4 Inspect headers/body for secrets
   - Expected: No API keys or sensitive secrets are present; TTL is < 60s
### UACC-106: UI matches reference design exactly
`Status`: PASSED
*Tests*: REQ-83 

**Test Objective:**
Confirm pixel-parity with `respect_doc_store/guidance/ui_design.html`, including segmented control animation.

**Prerequisites:**
- Access to `respect_doc_store/guidance/ui_design.html`
- Chrome stable on macOS

**Test Steps:**
[x] 106.1 Open /voice and the reference HTML side-by-side
   - Expected: Layout, spacing, typography, and card styling match
[x] 106.2 Interact with segmented control
   - Expected: Highlight animation timing and travel match the reference
[x] 106.3 Inspect buttons, inputs, and ranges
   - Expected: Hover/focus states, radii, borders, and shadows match
[x] 106.4 Resize to narrow viewport (≤ 920px)
   - Expected: Responsive layout matches the reference without regressions
### UACC-107: Theme switcher works and persists
`Status`: PASSED
*Tests*: REQ-84 

**Test Objective:**
Validate Aurora (default), Sunset, and Seafoam themes switch correctly and persist to localStorage.

**Prerequisites:**
- Chrome stable on macOS

**Test Steps:**
[x] 107.1 Open /voice and note the default theme
   - Expected: Default (Aurora) is active
[x] 107.2 Switch to Sunset and Seafoam sequentially
   - Expected: Tokens and appearance update immediately on each change
[x] 107.3 Reload the page
   - Expected: Last selected theme is restored automatically
[x] 107.4 Inspect Application → Local Storage
   - Expected: Key `voice.ui.v2.theme` exists with the selected theme id
### UACC-108: Turn detection modes function as specified
`Status`: PASSED
*Tests*: REQ-85 

**Test Objective:**
Verify Normal, Semantic, and Disabled modes apply and affect conversation turns.

**Prerequisites:**
- Working realtime connection (see UACC-101)

**Test Steps:**
[x] 108.1 Select Normal; set threshold/prefixMs/silenceMs to mid values
   - Expected: Session updates without reconnect; voice takes/ends turns per values
[x] 108.2 Switch to Semantic; adjust eagerness
   - Expected: Session updates; barge-in/cut-off behavior reflects eagerness
[x] 108.3 Switch to Disabled
   - Expected: No automatic turn taking; only manual control operates
[x] 108.4 Reload; verify persistence
   - Expected: Previously selected mode and values are restored
### UACC-109: Voice picker loads from bundled JSON and defaults to Marin
`Status`: PASSED
*Tests*: REQ-86 

**Test Objective:**
Verify the voice picker populates instantly from bundled JSON and selects “Marin” by default.

**Prerequisites:**
- Build includes `frontend/src/config/voice_options.json`

**Test Steps:**
[x] 109.1 Open /voice and observe the voice picker
   - Expected: Options present immediately without network fetch; default is “Marin”
[x] 109.2 Change the selection to another voice and start a session
   - Expected: Session applies the chosen voice; no errors
[x] 109.3 Reload the page
   - Expected: Last selected voice is restored from persistence
### UACC-110: Voice instructions apply to the session
`Status`: PASSED
*Tests*: REQ-87 

**Test Objective:**
Confirm editing the instructions text updates session style/persona at start and via live update.

**Prerequisites:**
- Working realtime connection (see UACC-101)

**Test Steps:**
[x] 110.1 Enter a distinctive style in the instructions textarea
   - Expected: Text persists immediately to `voice.ui.v2.styleText`
[x] 110.2 Start a session (or if running, trigger update)
   - Expected: Session reflects new style/persona in responses
[x] 110.3 Edit the instructions while connected
   - Expected: A live session update applies changes without reconnect
### UACC-111: All UI settings persist and restore
`Status`: PASSED
*Tests*: REQ-88 

**Test Objective:**
Ensure all settings (theme, voice, mode, thresholds, prefixMs, silenceMs, eagerness, debug, instructions) persist under `voice.ui.v2.*` and restore on reload.

**Prerequisites:**
- Chrome stable on macOS

**Test Steps:**
[x] 111.1 Change theme, voice, and turn detection values
   - Expected: Values stored under `voice.ui.v2.*`
[x] 111.2 Toggle the Debug panel and enter instructions text
   - Expected: Keys for debug and styleText persist
[x] 111.3 Reload the page
   - Expected: All previously set values restore exactly
### UACC-112: Debug panel toggles; no transcripts stored or shown
`Status`: PASSED
*Tests*: REQ-89 

**Test Objective:**
Validate the Debug panel toggles on/off and that no transcripts are displayed or persisted.

**Prerequisites:**
- Chrome stable on macOS; Application and Network tabs available

**Test Steps:**
[x] 112.1 Toggle Debug panel on and off
   - Expected: Panel shows ephemeral logs only; no transcript text
[x] 112.2 Conduct a short conversation
   - Expected: No transcript UI appears; no transcript writes to localStorage
[x] 112.3 Inspect Network and Storage
   - Expected: No network calls store transcripts; no transcript keys under storage
### UACC-102: Accessibility and hotkeys operate
`Status`: PASSED
*Tests*: REQ-90 

**Test Objective:**
Verify aria labels are present and hotkeys work: Space for Start/Stop; Cmd/Ctrl+M for Mute/Unmute.

**Prerequisites:**
- Chrome stable on macOS; DevTools Elements panel

**Test Steps:**
[x] 102.1 Inspect interactive controls in Elements
   - Expected: Meaningful aria labels on all interactive controls
[x] 102.2 Focus outside text inputs and press Space
   - Expected: Start/Stop toggles accordingly
[x] 102.3 Press Cmd+M (macOS) or Ctrl+M (Windows/Linux)
   - Expected: Mute/Unmute toggles accordingly
### UACC-103: Routes / and /voice load the UI
`Status`: PASSED
*Tests*: REQ-91 

**Test Objective:**
Confirm both `/voice` and `/` render the voice UI without 404s.

**Prerequisites:**
- App running locally

**Test Steps:**
[x] 103.1 Navigate to /voice
   - Expected: Voice UI loads successfully
[x] 103.2 Navigate to /
   - Expected: Voice UI renders or redirects to /voice without error
### UACC-104: Acceptance verified in Chrome on macOS
`Status`: PASSED
*Tests*: REQ-92 

**Test Objective:**
Ensure all acceptance tests are executed on Chrome (current stable) on macOS.

**Prerequisites:**
- Chrome stable on macOS installed

**Test Steps:**
[x] 104.1 Open Chrome → About Google Chrome and note version
   - Expected: Version matches current stable channel
[x] 104.2 Execute all UACC tests in this section on macOS
   - Expected: All pass in the stated environment
<!-- ReSpecT v0.1.0 -->