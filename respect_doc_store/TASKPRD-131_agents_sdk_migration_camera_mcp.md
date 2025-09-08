# TASKPRD-131: Agents SDK Migration + Camera + MCP Tasks
`Status`: ACTIVE
*Parent*: PRD-114: Migrate Realtime to TypeScript Agents SDK (WebRTC) + Camera Capture + MCP Toggle  

## Workspace Scope
Root: `/Users/kevinsullivan/code/test-app` (frontend React + Vite + TS; backend Flask token route; packages).
In scope: Replace browser realtime path with `@openai/agents` Realtime; add camera capture tool (UI‑gated); add MCP tools toggle with stub; remove legacy realtime client; preserve UX and privacy.
Out of scope: Actual MCP server; production deploy; server‑side image storage/processing; cross‑browser parity beyond Chrome stable.

## Pre-Development Project Tree
```text
<root>
  backend/
    app.py
    routes/
      realtime.py
    requirements.txt
  frontend/
    index.html
    vite.config.ts
    package.json
    src/
      pages/Voice.tsx
      state/ui_prefs.ts
      ui/*
  packages/
    realtime-client/            # legacy browser client (to remove)
    realtime-server/
      realtime_server/token.py  # ephemeral token mint helper
  scripts/
    verify.sh
  startup.sh
  respect_doc_store/
    PRD-114_ts_agents_realtime_camera_mcp.md
    ASD-113_realtime_voice.md
    guidance/typescript-agents-mpc.md
```

## Relevant Files
- `backend/app.py` — Flask app factory
- `backend/routes/realtime.py` — `GET|POST /api/realtime/token` endpoint
- `frontend/src/pages/Voice.tsx` — Voice UI and realtime wiring
- `frontend/src/state/ui_prefs.ts` — Local storage of UI preferences
- `frontend/vite.config.ts` — Dev proxy `/api → 127.0.0.1:5000`
- `packages/realtime-server/realtime_server/token.py` — Ephemeral token mint
- `packages/realtime-client/` — Legacy client to be removed
- `scripts/verify.sh` — Dev verification helper
- `respect_doc_store/guidance/typescript-agents-mpc.md` — SDK patterns and examples
- `respect_doc_store/ASD-113_realtime_voice.md` — Architecture context
- `respect_doc_store/PRD-114_ts_agents_realtime_camera_mcp.md` — Parent PRD text

### Proposed New Files
- `frontend/src/agents/realtime_agent.ts` — Create/configure `RealtimeAgent` and `RealtimeSession`; expose start/stop/update APIs.
- `frontend/src/tools/capture_camera.ts` — Browser tool to capture a single PNG frame (UI‑gated) and return `{ image, width, height }`.
- `frontend/src/tools/mcp_proxy_stub.ts` — Stub MCP proxy tool returning informative stub responses; no network access.
- `frontend/src/ui/CameraToggle.tsx` — UI toggle for camera capture permission and indicator during capture.
- `frontend/src/ui/McpToggle.tsx` — UI toggle and stub config fields (endpoint, token) for MCP tools enablement.

### Existing Files Modified
- `frontend/src/pages/Voice.tsx` — Replace legacy client usage with Agents SDK; wire events and new toggles.
- `frontend/src/state/ui_prefs.ts` — Persist `voice.ui.v2.allowCamera` and `voice.ui.v2.enableMcp` keys.
- `frontend/package.json` — Add `@openai/agents` dependency.
- `startup.sh` — Remove references to legacy client if present.
- `scripts/verify.sh` — Update checks to reflect Agents SDK path.

## Implementation Tasks

### TASK-132: Integrate Agents SDK Realtime in frontend
`Status`: NEW
*Implements*: REQ-128,REQ-130,REQ-120,REQ-129  
*Description*: Replace the custom browser realtime client with `@openai/agents` Realtime by creating a `RealtimeAgent` and `RealtimeSession`, connecting via backend‑minted ephemeral key, and wiring session events to the existing UI and debug panel.  
*Acceptance Criteria*:
- Uses `@openai/agents/realtime` (`RealtimeAgent`, `RealtimeSession`) for connect/start/stop  
- Fetches ephemeral token from `GET|POST /api/realtime/token` immediately before connect  
- Wires `transcript`, `response`, `tool_call`, `tool_result`, and interrupt events to UI/debug  
- Applies default `turnDetection: { type: "server_vad" }` and supports live `session.update`  
- Works in Chrome (current stable) on macOS  
*Reference*:
- `respect_doc_store/guidance/typescript-agents-mpc.md`
### TASK-133: Voice/model controls and persistence
`Status`: NEW
*Implements*: REQ-129,REQ-120,REQ-126  
*Description*: Keep the existing voice picker and model configuration functional with the Agents SDK; ensure changes apply via `session.update` when possible and persist across reloads using existing `localStorage` keys.  
*Acceptance Criteria*:
- Default model `gpt-realtime` is configurable; displayed in UI  
- Changing voice updates active session without full reconnect when supported  
- Turn detection controls map to `session.update` and reflect current state  
- `localStorage` keys remain stable; settings persist across reloads  
- Hotkeys and accessibility behaviors unchanged
### TASK-134: Camera capture tool with explicit UI gating
`Status`: NEW
*Implements*: REQ-121,REQ-122  
*Description*: Implement a browser‑local tool `capture_camera` that returns a PNG data URL only when the user’s “Allow camera capture requests” toggle is on; otherwise return a denied result. Add a brief visible indicator during capture.  
*Acceptance Criteria*:
- UI toggle `Allow camera capture requests` defaults to off  
- When on: uses `getUserMedia({ video: true })` and `ImageCapture.grabFrame()`; stops track after capture  
- Tool returns `{ image: <dataUrl>, width, height }` to the model  
- When off: tool returns a denied result without touching the camera  
- No image uploads to server; indicator visible when a capture occurs
### TASK-135: MCP tools enablement (stub only)
`Status`: NEW
*Implements*: REQ-123  
*Description*: Add an “Enable MCP tools” toggle and stub configuration fields (endpoint, token). Register a placeholder `mcp_proxy` tool that returns a stubbed message when enabled; no network calls performed.  
*Acceptance Criteria*:
- UI toggle `Enable MCP tools` and stub config fields appear in settings  
- Enabling registers `mcp_proxy` stub; calls return `{ status: "stub" | "disabled", message }`  
- Disabling removes the tool; no network requests are made
### TASK-136: Remove legacy realtime client and dead code
`Status`: NEW
*Implements*: REQ-124,REQ-127  
*Description*: Remove `packages/realtime-client/` and all references; update imports/usages across the frontend; prune obsolete scripts and codepaths revealed by the migration.  
*Acceptance Criteria*:
- `packages/realtime-client/` removed from repo  
- `rg` shows no references to removed modules  
- Frontend builds and runs using only Agents SDK path  
- Dev scripts and docs updated; no dead imports remain
### TASK-137: Security and acceptance verification
`Status`: NEW
*Implements*: REQ-125,REQ-130,REQ-126  
*Description*: Verify ephemeral token usage and acceptance environment; ensure no transcript storage added and privacy posture maintained.  
*Acceptance Criteria*:
- Frontend never embeds long‑lived API keys; ephemeral TTL < 60s  
- Manual verification passes in Chrome on macOS  
- No transcript persistence introduced; debug panel remains in‑memory  
- Existing accessibility and hotkeys remain functional

<!-- ReSpecT v0.1.0 -->