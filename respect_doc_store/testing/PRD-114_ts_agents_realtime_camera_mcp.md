# PRD-114: Migrate Realtime to TypeScript Agents SDK (WebRTC) + Camera Capture + MCP Toggle
`Status`: TESTING
`Referenced by`: TASKPRD-131
## Overview
Migrate the existing browser realtime integration to the official OpenAI TypeScript Agents SDK with Realtime (WebRTC), preserving the current voice UI and settings while simplifying client code. Add an optional, user‑controlled camera capture tool that the agent can request during a realtime session. Provide a UI toggle to enable Model Context Protocol (MCP) tools with stub configuration only (no live MCP server integration yet). Remove legacy, unused realtime client code as part of the migration.

## Technical Considerations
- Frameworks: React + Vite + TypeScript (frontend), Flask (backend).
- SDK: `@openai/agents` and `@openai/agents/realtime` for `RealtimeAgent` and `RealtimeSession`.
- Model: Default to `gpt-realtime` (configurable); reuse existing voice selection UI.
- Auth: Backend-minted ephemeral session keys; never expose long‑lived API keys to the browser.
- Turn detection: Default to server VAD (e.g., `{ type: "server_vad" }`), continue mapping existing UI turn detection controls to `session.update`.
- Tools: Local browser tools via realtime tool API (camera capture). MCP tools: UI toggle and stub config only.
- Privacy: No transcript storage. Camera capture explicitly gated by a user toggle and browser permission; return only a PNG data URL client‑side.
- Removal: Delete legacy custom realtime client code and references once the SDK path is integrated and verified.
- Acceptance: Chrome (current stable) on macOS.

## Workspace Scope
Project root: `/Users/kevinsullivan/code/test-app`.

In scope:
- Replace browser realtime stack with `@openai/agents` Realtime (`RealtimeAgent` + `RealtimeSession`).
- Continue using backend token mint endpoint for ephemeral sessions.
- Integrate camera capture as an agent tool, behind an explicit UI toggle.
- Add an “Enable MCP tools” UI toggle with stub configuration fields (endpoint, token), but no live MCP connections.
- Remove legacy, unused realtime client code and update imports/usages accordingly.

Out of scope:
- Implementing an actual MCP server or network bridge.
- Cross‑browser parity beyond Chrome stable (best‑effort only).
- Server‑side image storage or processing for camera captures.

## Reference Files
- `respect_doc_store/guidance/typescript-agents-mpc.md` — TS Agents SDK + Realtime patterns, tool calling, camera example, MCP notes.
- `ASD-113` — Greenfield Web App Scaffold (Realtime Voice) Architecture Summary 2025‑09‑07.
- `PRD-74` — Realtime Voice Phase 2 — True Realtime (WebRTC), Themes, Turn Detection.

## Architecture

### ADR-115: Realtime client migration to TypeScript Agents SDK

**Context and Problem Statement**
The current browser realtime integration uses a custom client library. We want tighter alignment with the official TypeScript Agents SDK, reduce maintenance, and unlock built‑in realtime and tool calling primitives.

**Decision Drivers**
- Official SDK support for realtime and tools (lower maintenance).
- Cleaner event model and session controls.
- Compatibility with existing voice UI and turn detection.

**Considered Options**
1. Maintain custom WebRTC client and event plumbing.
2. Wrap the custom client behind a compatibility layer.
3. Adopt `@openai/agents` Realtime (`RealtimeAgent`/`RealtimeSession`).

**Decision Outcome**
Chosen option: 3 — Adopt the Agents SDK Realtime components in the browser.

**Rationale**
Reduces bespoke code, standardizes tool calling, and aligns with current platform documentation and samples.

**Implementation Notes**
- Create a `RealtimeAgent` with concise instructions; wire to `RealtimeSession`.
- Set default `turnDetection: { type: "server_vad" }` and map UI changes via `session.update`.
- Bind session events (`transcript`, `response`, `tool_call`, `tool_result`) to existing UI/debug panel.
- Apply selected voice/model via session options or updates.

### ADR-116: Ephemeral session keys via backend token endpoint

**Context and Problem Statement**
Security requires minting short‑lived ephemeral keys server‑side; the browser must never receive long‑lived secrets.

**Decision Drivers**
- Follow best practices for realtime sessions.
- Keep existing Flask route and Python helper where applicable.

**Decision Outcome**
Continue using the backend token endpoint (e.g., `GET/POST /api/realtime/token`) to mint ephemeral credentials for WebRTC sessions.

**Implementation Notes**
- TTL < 60s, responses include `{ token, model?, expires_at? }`.
- Enforce HTTPS in production and CSRF protections on the route.
- Frontend fetches the token immediately before `session.connect({ apiKey })`.

### ADR-117: Camera capture tool and UI gating

**Context and Problem Statement**
Enable the realtime agent to request a single still image capture when the user explicitly allows it.

**Decision Drivers**
- Strong privacy posture and clear user control.
- Minimal client‑side implementation with no server storage.

**Decision Outcome**
Provide a browser‑local tool `capture_camera` that returns a PNG data URL, available only when the user toggles camera access on and the browser permission has been granted.

**Implementation Notes**
- UI: Add “Allow camera capture requests” toggle (default: off). When off, the tool returns a denied result without touching the camera.
- Use `navigator.mediaDevices.getUserMedia({ video: true })` and `ImageCapture.grabFrame()`; call `track.stop()` after each capture.
- Do not upload images to the server; return `{ image: <dataUrl>, width, height }` to the model.
- Consider a brief visible indicator when a capture occurs.

### ADR-118: MCP tools enablement (stub only)

**Context and Problem Statement**
We want to prepare for MCP tool usage without committing to any server or schema mapping yet.

**Decision Drivers**
- Future‑proofing and UI preparedness.
- Avoid premature coupling to a specific MCP endpoint.

**Decision Outcome**
Expose an “Enable MCP tools” UI toggle and stub configuration fields (endpoint URL, token). When enabled, register a placeholder proxy tool that returns an informative stub response; no network calls are performed.

**Implementation Notes**
- Tool name example: `mcp_proxy` with `{ name: string, args: object }` parameters; `execute` returns `{ status: "disabled" | "stub", message }`.
- All MCP integration points remain no‑ops until a real server is provided.

### ADR-119: Remove legacy realtime client code

**Context and Problem Statement**
Maintaining two realtime stacks increases complexity and causes confusion.

**Decision Drivers**
- Reduce technical debt.
- Single source of truth for realtime behavior.

**Decision Outcome**
Delete the legacy custom realtime client and all references once the Agents SDK path is integrated and verified.

**Implementation Notes**
- Remove `packages/realtime-client/` and any direct usage across the frontend.
- Keep the backend token route and supporting code (Python helper) unless replaced by equivalent logic directly in the Flask route.
- Update imports, app wiring, and any dev scripts to remove unused codepaths.

## Requirements

### REQ-128: Replace browser realtime with Agents SDK
`Status`: TESTING
`Implementing Tasks`: TASK-132 (COMPLETED)
`Covering Tests`: SACC-139,UACC-142
*Pattern*: Interface contract  
*Statement*: The app SHALL use `@openai/agents` Realtime (`RealtimeAgent`, `RealtimeSession`) for realtime voice, replacing the custom client.  
*Rationale*: Align with official SDK and reduce bespoke code.  
*Fit*: Start/stop connects and disconnects cleanly; events (`transcript`, `response`, `tool_call`, `tool_result`) surface in the UI/debug.
### REQ-129: Preserve voice selection and model choice
`Status`: TESTING
`Implementing Tasks`: TASK-132 (COMPLETED),TASK-133 (COMPLETED)
`Covering Tests`: SACC-139,UACC-142
*Pattern*: State‑driven  
*Statement*: The existing voice picker SHALL remain functional and apply to the session; the default model SHALL be `gpt-realtime` and be configurable.  
*Rationale*: Maintain current UX while adopting the SDK.  
*Fit*: Changing voice updates the active session without full reconnect when supported; persisted across reloads per existing behavior.
### REQ-130: Ephemeral token endpoint usage
`Status`: TESTING
`Implementing Tasks`: TASK-132 (COMPLETED),TASK-137 (COMPLETED)
`Covering Tests`: SACC-140,UACC-143
*Pattern*: Interface contract  
*Statement*: The frontend SHALL fetch an ephemeral session key from the backend (e.g., `GET/POST /api/realtime/token`) immediately before connecting; no long‑lived keys are exposed to the browser.  
*Rationale*: Security best practice.  
*Fit*: Network inspection shows a short‑lived token; TTL < 60s; no secrets in responses.
### REQ-120: Turn detection defaults and updates
`Status`: TESTING
`Implementing Tasks`: TASK-132 (COMPLETED),TASK-133 (COMPLETED)
`Covering Tests`: SACC-139,UACC-142
*Pattern*: State‑driven  
*Statement*: The session SHALL default to server VAD and SHALL reflect the UI’s turn detection settings via `session.update`.  
*Rationale*: Preserve turn behavior and configurability.  
*Fit*: Toggling values results in realtime changes without reconnect (when supported) and restores on reload.
### REQ-121: Camera capture tool gated by UI toggle
`Status`: TESTING
`Implementing Tasks`: TASK-134 (COMPLETED)
`Covering Tests`: SACC-139,UACC-144
*Pattern*: Capability  
*Statement*: Provide a local tool `capture_camera` that, when the user’s “Allow camera capture requests” toggle is on, captures a single PNG frame and returns a data URL; when off, it SHALL return a denied result.  
*Rationale*: Enable vision inputs with explicit user consent.  
*Fit*: With toggle on, the agent can request a capture and receives `{ image, width, height }`; with toggle off, tool calls are denied; tracks are stopped after capture.
### REQ-122: Camera privacy and UX
`Status`: TESTING
`Implementing Tasks`: TASK-134 (COMPLETED)
`Covering Tests`: UACC-144
*Pattern*: Process  
*Statement*: The UI SHALL clearly indicate when a capture occurs and SHALL NOT upload images to the server.  
*Rationale*: Privacy and user trust.  
*Fit*: Visual indicator present; no image network requests observed; data lives in memory only.
### REQ-123: MCP tools enablement (stub only)
`Status`: TESTING
`Implementing Tasks`: TASK-135 (COMPLETED)
`Covering Tests`: SACC-139,UACC-145
*Pattern*: Capability  
*Statement*: Provide an “Enable MCP tools” toggle with stub configuration fields and a placeholder `mcp_proxy` tool that returns a stubbed response without network access.  
*Rationale*: Prepare for MCP integration without committing to an endpoint.  
*Fit*: Enabling the toggle registers the stub tool; calls return a stubbed message; disabling removes it.
### REQ-124: Remove legacy realtime code
`Status`: TESTING
`Implementing Tasks`: TASK-136 (COMPLETED)
`Covering Tests`: SACC-138
*Pattern*: Environmental  
*Statement*: Remove `packages/realtime-client/` and any now‑unused codepaths, imports, or scripts related to the custom realtime client.  
*Rationale*: Reduce technical debt.  
*Fit*: Codebase builds and runs without references to the removed modules; repository tree no longer contains the legacy client.
### REQ-125: Acceptance environment
`Status`: TESTING
`Implementing Tasks`: TASK-137 (COMPLETED)
`Covering Tests`: UACC-146
*Pattern*: Environmental  
*Statement*: Acceptance SHALL target Chrome (current stable) on macOS.  
*Rationale*: Consistent evaluation environment.  
*Fit*: Manual verification passes in Chrome on macOS.
### REQ-126: Accessibility, persistence, and privacy unaffected
`Status`: TESTING
`Implementing Tasks`: TASK-133 (COMPLETED),TASK-137 (COMPLETED)
`Covering Tests`: SACC-141,UACC-142,UACC-146
*Pattern*: Interface contract  
*Statement*: Preserve existing accessibility and hotkeys; persist settings as today; do not add transcript storage.  
*Rationale*: Maintain UX and privacy guarantees.  
*Fit*: Hotkeys work; `localStorage` keys remain; no transcripts are stored.
### REQ-127: Remove unused/deprecated codebase elements
`Status`: TESTING
`Implementing Tasks`: TASK-136 (COMPLETED)
`Covering Tests`: SACC-138
*Pattern*: Environmental  
*Statement*: Identify and remove unused or deprecated modules, components, routes, scripts, styles, and dead imports uncovered by this migration so the repository contains only the Agents SDK–based realtime path and its dependencies.  
*Rationale*: Reduce technical debt and maintenance surface; improve security and clarity.  
*Fit*: Repo builds and runs; searches show no references to removed modules; no deprecation markers remain; CI/static checks (if present) pass without unused code warnings.

## Acceptance Tests
### UACC-142: Realtime session lifecycle; voice/model; turn detection
`Status`: NEW
*Tests*: REQ-128, REQ-129, REQ-120, REQ-126

**Test Objective:**
Validate realtime connect/start/stop works with the Agents SDK; changing voice, model, and turn detection updates the active session; accessibility/hotkeys unaffected and settings persist.

**Prerequisites:**
- Chrome (current stable) on macOS.
- Backend and frontend dev servers running; app available at `/voice`.
- Microphone permission granted when prompted.

**Test Steps:**
[ ] 142.1 Navigate to `/voice` and click Start Session.
   - Expected: Session connects without errors; UI shows active state; transcript and responses appear when speaking.
[ ] 142.2 Change the selected voice and speak again.
   - Expected: Voice changes take effect without full reconnect (when supported); audio output reflects new voice.
[ ] 142.3 Change the model to `gpt-realtime` (or another value) and continue.
   - Expected: Model updates apply via live session update; no page reload required.
[ ] 142.4 Toggle turn detection settings (e.g., server VAD on/off) while connected.
   - Expected: Changes reflect immediately via `session.update`; UI stays in sync.
[ ] 142.5 Use hotkeys and accessibility flows as before; then click Stop Session.
   - Expected: Hotkeys still operate; ARIA/keyboard flows unchanged; session stops cleanly without console errors; settings persist across reload.
### UACC-143: Ephemeral token endpoint and TTL
`Status`: NEW
*Tests*: REQ-130

**Test Objective:**
Confirm the browser fetches a short-lived token from the backend immediately before connect; no long-lived keys are exposed.

**Prerequisites:**
- Chrome DevTools open on the Network tab.
- Backend and frontend dev servers running; app at `/voice`.

**Test Steps:**
[ ] 143.1 Click Start Session and observe network requests.
   - Expected: A request to `/api/realtime/token` occurs immediately before connect.
[ ] 143.2 Inspect the response body/headers for TTL or expiry information.
   - Expected: TTL is < 60 seconds, or an expires_at indicates short-lived usage; token value appears ephemeral.
[ ] 143.3 Stop the session and start again; compare tokens.
   - Expected: A new token is minted; tokens are not reused across sessions; no long-lived API keys appear in any request/response.
### UACC-144: Camera capture gating, indicator, and privacy
`Status`: NEW
*Tests*: REQ-121, REQ-122

**Test Objective:**
Verify camera capture only occurs when explicitly enabled, shows a visible indicator, and no images are uploaded to the server.

**Prerequisites:**
- Chrome on macOS; allow mic/camera permissions when prompted.
- App running at `/voice`.

**Test Steps:**
[ ] 144.1 Ensure the "Allow camera capture requests" toggle is OFF; ask the agent to capture an image.
   - Expected: The tool returns a denied result; no camera permission prompt; no capture occurs.
[ ] 144.2 Turn ON the toggle and retry a capture.
   - Expected: Browser may prompt for camera permission; upon capture, a brief indicator is visible.
[ ] 144.3 Observe post-capture behavior.
   - Expected: Video track stops after capture; a PNG data URL plus dimensions are returned; no uploads to backend occur (verify Network shows no image uploads).
### UACC-145: MCP tools toggle (stub behavior)
`Status`: NEW
*Tests*: REQ-123

**Test Objective:**
Ensure the MCP toggle registers a stub tool and returns stubbed responses without any network calls; disabling removes access.

**Prerequisites:**
- App running at `/voice`.

**Test Steps:**
[ ] 145.1 Enable the "MCP tools" toggle and provide sample endpoint/token values.
   - Expected: UI accepts values; no external network requests are made.
[ ] 145.2 Invoke the MCP proxy tool (e.g., via UI or by asking the agent to call it).
   - Expected: A stubbed response is returned (e.g., `{ status: "stub" | "disabled", message }`).
[ ] 145.3 Disable the toggle and attempt invocation again.
   - Expected: Tool becomes unavailable or returns `{ status: "disabled" }`.
### UACC-146: Acceptance environment, a11y, hotkeys, persistence, and transcripts
`Status`: NEW
*Tests*: REQ-125, REQ-126

**Test Objective:**
Validate acceptance in Chrome on macOS; verify accessibility and hotkeys remain unchanged; settings persist; no transcript storage introduced.

**Prerequisites:**
- Chrome (current stable) on macOS.
- App running at `/voice`.

**Test Steps:**
[ ] 146.1 Use the app in Chrome and perform a typical session.
   - Expected: No UI or performance issues specific to Chrome/macOS.
[ ] 146.2 Exercise hotkeys and accessibility flows (keyboard navigation, ARIA labels).
   - Expected: Behaviors match prior releases; no regressions.
[ ] 146.3 Change settings (voice, model, toggles) and reload.
   - Expected: Settings persist via existing localStorage keys; values restore on reload.
[ ] 146.4 Inspect localStorage and app/network behavior for transcripts.
   - Expected: No transcripts are stored or uploaded; debug panel remains in-memory only.
### SACC-138: Legacy realtime client fully removed
`Status`: NEW
*Tests*: REQ-124, REQ-127

**Test Objective:**
Verify the legacy realtime client is removed from the repo and no references remain.

**Prerequisites:**
- Workspace access to repository files.

**Test Steps:**
[ ] 138.1 Search for the legacy client directory.
   - Expected: `packages/realtime-client/` does not exist in the repository tree.
[ ] 138.2 Search for references or aliases to `realtime-client`.
   - Expected: `rg -n "realtime-client"` returns no matches in source files or configs.
[ ] 138.3 Check imports/aliases.
   - Expected: No tsconfig/vite aliases or imports referencing the legacy client remain; build scripts contain no references.
### SACC-139: Agents SDK integration and tools present
`Status`: NEW
*Tests*: REQ-128, REQ-120, REQ-129, REQ-121, REQ-123

**Test Objective:**
Confirm Agents SDK integration is present with default server VAD turn detection; voice/model updates via session.update; camera tool and MCP stub exist.

**Prerequisites:**
- Workspace access to repository files.

**Test Steps:**
[ ] 139.1 Verify Agents SDK imports and integration files.
   - Expected: `frontend/src/agents/realtime_agent.ts` exists and imports from `@openai/agents` or `@openai/agents/realtime`; `frontend/src/pages/Voice.tsx` uses the new agent/session.
[ ] 139.2 Check default turn detection and live updates.
   - Expected: Source contains `turnDetection: { type: "server_vad" }` and uses `session.update` for voice/model/turn changes.
[ ] 139.3 Verify camera tool implementation.
   - Expected: `frontend/src/tools/capture_camera.ts` exists; uses `getUserMedia` and stops tracks after capture.
[ ] 139.4 Verify MCP stub tool implementation.
   - Expected: `frontend/src/tools/mcp_proxy_stub.ts` exists; returns stubbed responses; no network calls.
### SACC-140: Backend ephemeral token route and TTL enforcement
`Status`: NEW
*Tests*: REQ-130

**Test Objective:**
Verify the backend implements `/api/realtime/token` and enforces a short TTL.

**Prerequisites:**
- Workspace access to backend files.

**Test Steps:**
[ ] 140.1 Locate the token route in backend code.
   - Expected: A Flask route exists at `GET|POST /api/realtime/token` (e.g., in `backend/routes/realtime.py`).
[ ] 140.2 Inspect token generation logic for expiry.
   - Expected: TTL < 60s is enforced (or an equivalent expiry mechanism) and the response includes only short-lived credentials.
[ ] 140.3 Confirm no long-lived keys exposed to the browser.
   - Expected: No hardcoded API keys in frontend; route returns ephemeral token only.
### SACC-141: No transcript persistence introduced
`Status`: NEW
*Tests*: REQ-126

**Test Objective:**
Ensure no client or server code persists conversation transcripts to storage.

**Prerequisites:**
- Workspace access to repository files.

**Test Steps:**
[ ] 141.1 Search for transcript storage in frontend.
   - Expected: `rg -n "transcript" frontend` returns no writes to localStorage/indexedDB/files; debug panel remains in-memory.
[ ] 141.2 Search for transcript storage in backend.
   - Expected: No file/database writes involving transcripts or PII; no endpoints store transcript data.
<!-- ReSpecT v0.1.0 -->