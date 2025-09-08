# PRD-114: Migrate Realtime to TypeScript Agents SDK (WebRTC) + Camera Capture + MCP Toggle
`Status`: ACTIVE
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
`Status`: NEW
`Implementing Tasks`: TASK-132 (NEW)
*Pattern*: Interface contract  
*Statement*: The app SHALL use `@openai/agents` Realtime (`RealtimeAgent`, `RealtimeSession`) for realtime voice, replacing the custom client.  
*Rationale*: Align with official SDK and reduce bespoke code.  
*Fit*: Start/stop connects and disconnects cleanly; events (`transcript`, `response`, `tool_call`, `tool_result`) surface in the UI/debug.
### REQ-129: Preserve voice selection and model choice
`Status`: NEW
`Implementing Tasks`: TASK-132 (NEW),TASK-133 (NEW)
*Pattern*: State‑driven  
*Statement*: The existing voice picker SHALL remain functional and apply to the session; the default model SHALL be `gpt-realtime` and be configurable.  
*Rationale*: Maintain current UX while adopting the SDK.  
*Fit*: Changing voice updates the active session without full reconnect when supported; persisted across reloads per existing behavior.
### REQ-130: Ephemeral token endpoint usage
`Status`: NEW
`Implementing Tasks`: TASK-132 (NEW),TASK-137 (NEW)
*Pattern*: Interface contract  
*Statement*: The frontend SHALL fetch an ephemeral session key from the backend (e.g., `GET/POST /api/realtime/token`) immediately before connecting; no long‑lived keys are exposed to the browser.  
*Rationale*: Security best practice.  
*Fit*: Network inspection shows a short‑lived token; TTL < 60s; no secrets in responses.
### REQ-120: Turn detection defaults and updates
`Status`: NEW
`Implementing Tasks`: TASK-132 (NEW),TASK-133 (NEW)
*Pattern*: State‑driven  
*Statement*: The session SHALL default to server VAD and SHALL reflect the UI’s turn detection settings via `session.update`.  
*Rationale*: Preserve turn behavior and configurability.  
*Fit*: Toggling values results in realtime changes without reconnect (when supported) and restores on reload.
### REQ-121: Camera capture tool gated by UI toggle
`Status`: NEW
`Implementing Tasks`: TASK-134 (NEW)
*Pattern*: Capability  
*Statement*: Provide a local tool `capture_camera` that, when the user’s “Allow camera capture requests” toggle is on, captures a single PNG frame and returns a data URL; when off, it SHALL return a denied result.  
*Rationale*: Enable vision inputs with explicit user consent.  
*Fit*: With toggle on, the agent can request a capture and receives `{ image, width, height }`; with toggle off, tool calls are denied; tracks are stopped after capture.
### REQ-122: Camera privacy and UX
`Status`: NEW
`Implementing Tasks`: TASK-134 (NEW)
*Pattern*: Process  
*Statement*: The UI SHALL clearly indicate when a capture occurs and SHALL NOT upload images to the server.  
*Rationale*: Privacy and user trust.  
*Fit*: Visual indicator present; no image network requests observed; data lives in memory only.
### REQ-123: MCP tools enablement (stub only)
`Status`: NEW
`Implementing Tasks`: TASK-135 (NEW)
*Pattern*: Capability  
*Statement*: Provide an “Enable MCP tools” toggle with stub configuration fields and a placeholder `mcp_proxy` tool that returns a stubbed response without network access.  
*Rationale*: Prepare for MCP integration without committing to an endpoint.  
*Fit*: Enabling the toggle registers the stub tool; calls return a stubbed message; disabling removes it.
### REQ-124: Remove legacy realtime code
`Status`: NEW
`Implementing Tasks`: TASK-136 (NEW)
*Pattern*: Environmental  
*Statement*: Remove `packages/realtime-client/` and any now‑unused codepaths, imports, or scripts related to the custom realtime client.  
*Rationale*: Reduce technical debt.  
*Fit*: Codebase builds and runs without references to the removed modules; repository tree no longer contains the legacy client.
### REQ-125: Acceptance environment
`Status`: NEW
`Implementing Tasks`: TASK-137 (NEW)
*Pattern*: Environmental  
*Statement*: Acceptance SHALL target Chrome (current stable) on macOS.  
*Rationale*: Consistent evaluation environment.  
*Fit*: Manual verification passes in Chrome on macOS.
### REQ-126: Accessibility, persistence, and privacy unaffected
`Status`: NEW
`Implementing Tasks`: TASK-133 (NEW),TASK-137 (NEW)
*Pattern*: Interface contract  
*Statement*: Preserve existing accessibility and hotkeys; persist settings as today; do not add transcript storage.  
*Rationale*: Maintain UX and privacy guarantees.  
*Fit*: Hotkeys work; `localStorage` keys remain; no transcripts are stored.
### REQ-127: Remove unused/deprecated codebase elements
`Status`: NEW
`Implementing Tasks`: TASK-136 (NEW)
*Pattern*: Environmental  
*Statement*: Identify and remove unused or deprecated modules, components, routes, scripts, styles, and dead imports uncovered by this migration so the repository contains only the Agents SDK–based realtime path and its dependencies.  
*Rationale*: Reduce technical debt and maintenance surface; improve security and clarity.  
*Fit*: Repo builds and runs; searches show no references to removed modules; no deprecation markers remain; CI/static checks (if present) pass without unused code warnings.

<!-- ReSpecT v0.1.0 -->