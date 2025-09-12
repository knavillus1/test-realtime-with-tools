# ASD-159: Test Realtime with Tools Architecture Summary 2025-09-12
## Overview
Monorepo with a Flask backend and a React + Vite + TypeScript frontend. The browser connects directly to OpenAI Realtime over WebRTC using short‑lived, server‑minted ephemeral tokens. The backend is stateless and exposes health, demo, and a token minting endpoint; the frontend includes a realtime voice demo with optional camera capture as a tool. No databases or persistent storage are used.

## Purpose and Scope
- Purpose: Provide a concise, shared understanding of the current architecture, boundaries, and key decisions for this repo.
- Scope: `backend/` Flask APIs and `frontend/` SPA for local development. Production hardening and non‑realtime features are out of scope.

## Change Context Since Last ASD
This ASD supersedes ASD-127 and incorporates the Architecture Review (PRD‑128) and its ADRs.
- Referenced ADRs: 
  - ADR-129: Package backend and clean relative imports
  - ADR-130: Centralized runtime configuration (`backend/config.py`)
  - ADR-131: Extract lightweight rate limiter utility (`backend/utils/rate_limit.py`)
  - ADR-132: Keep stdlib HTTP for token mint with retries/injection
  - ADR-133: Response-specific CORS allowlist; no credentials
  - ADR-134: Modularize RealtimeVoiceClient (sessionConfig, dcRouter, usage, tools)
  - ADR-135: Clarify DataChannel roles; gated send path
  - ADR-136: Event parsing router for DC messages
- Referenced PRDs: PRD-128 (Architecture review and refactor plan)

## Architecture Principles and Quality Attributes
- Principles: Simplicity; least‑privilege with secrets; local‑first; explicit user consent for media; observable by opt‑in.
- Quality Attributes: Low latency (audio), maintainability, portability (Chrome/Safari), safety (no secret leakage), testability.

## System Modules and Boundaries

### Module: Backend API (Flask)
- Responsibility: Expose JSON endpoints for health, demo, and ephemeral token issuance.
- Key Entities/Concepts: Flask app factory (`backend/app.py`), blueprints `demo` and `realtime`.
- Public Interfaces (provided):
  - GET `/api/health`: `{ status: "ok" }`.
  - GET `/api/hello`: demo response.
  - GET `/api/realtime/token`: `{ token, expires_at, model, api_base }`.
- Consumed Interfaces (required): OpenAI `POST /v1/realtime/sessions` to mint ephemeral tokens.
- Data Owned: None (stateless); in‑memory rate‑limit window.
- Observability: Flask logging; token errors warn; no secrets in responses.
- Risks/Notes: Origin allowlist enforced per‑response; lightweight per‑IP rate limiting.

### Module: Token Service (`backend/services/openai_tokens.py`)
- Responsibility: Create short‑lived OpenAI Realtime sessions.
- Interfaces (provided): `issue_ephemeral_session() -> (token, expires_at)`.
- Dependencies: Env `OPENAI_API_KEY`, optional `OPENAI_REALTIME_MODEL`, `OPENAI_API_BASE`; stdlib HTTP with small retry/backoff (ADR‑132).
- Risks/Notes: Never exposes long‑lived API key; clear error typing (`TokenIssueError`).

### Module: Runtime Config (`backend/config.py`)
- Responsibility: Single source of truth for env‑driven settings (ADR‑130).
- Interfaces (provided): `Config.from_env()`; dataclass stored on `app.config["APP_CONFIG"]`.
- Settings: `ALLOWED_ORIGINS`, `REALTIME_RATE_WINDOW_SECONDS`, `REALTIME_RATE_MAX_REQUESTS`, `OPENAI_REALTIME_MODEL`, `OPENAI_API_BASE`.

### Module: Rate Limiter (`backend/utils/rate_limit.py`)
- Responsibility: Resettable sliding‑window limiter used by token route (ADR‑131).
- Interfaces (provided): `SlidingWindowLimiter.allow(key)`, `reset()`, `set_params(...)`.

### Module: Frontend App (React + Vite)
- Responsibility: SPA shell and demo pages.
- Key Routes: `/` (landing), `/hello` (hello demo), `/realtime-voice` (voice demo).
- Dev: Vite proxy forwards `/api/*` to Flask.

### Module: Realtime Voice Client (`frontend/src/services/realtimeClient.ts`)
- Responsibility: Manage WebRTC session to OpenAI Realtime; mic capture; remote audio; data‑channel events; usage logging; optional camera tool wiring.
- Interfaces (provided): `start(audioEl)`, `stop()`, `toggleMute()`, `setDebug()`, transcript callbacks, camera toggles.
- Internals aligned with ADR‑134/135/136: outbound/inbound DC roles; centralized send path; DC event router; modular helpers.

### Module: DC Event Router (`frontend/src/services/dcRouter.ts`)
- Responsibility: Normalize representative DataChannel messages and dispatch callbacks (ADR‑136).
- Interfaces: `routeDCEvent(obj, handlers)` for transcripts, tool calls, usage, completion.

### Module: Camera Tool + Panel
- Responsibility: Optional camera enablement with live preview and a capture tool exposed to the agent when enabled.
- Components/Files: `CameraPanel.tsx`, `tools/capture_camera.ts`, `services/tools/captureHandler.ts`.
- Interfaces: UI toggle + preview; capture helper returns downscaled data URL.
- Risks/Notes: Strictly opt‑in; throttled; conservative payload sizes.

### Module: Conversation Panel
- Responsibility: Minimal transcript display for User/Assistant streaming updates and finals.
- File: `components/ConversationBox.tsx`.

## Dependency Graphs
```text
frontend (React SPA)
  ├─ route /hello  ──► GET /api/hello ──► backend (Flask)
  └─ route /realtime-voice
       ├─ RealtimeVoiceClient ──► GET /api/realtime/token ──► backend
       │                           └─► POST /v1/realtime/sessions (OpenAI)
       ├─ WebRTC PeerConnection ──► OpenAI Realtime (audio + DC)
       └─ (optional) capture_camera ──► attach image to conversation

backend (Flask)
  ├─ /api/health, /api/hello
  └─ /api/realtime/token ──► OpenAI Realtime sessions API
```

## Interfaces and Contracts

### Interface: Health API
- Producer/Owner: Backend API
- Consumer(s): Scripts, humans
- Type: HTTP JSON
- Endpoint: GET `/api/health`
- Response: `{ status: "ok" }`
- Errors: 5xx on server error

### Interface: Hello API
- Producer/Owner: Backend API (demo)
- Consumer(s): Frontend `/hello`
- Type: HTTP JSON
- Endpoint: GET `/api/hello`
- Response: `{ message: string }`

### Interface: Realtime Token API
- Producer/Owner: Backend realtime blueprint
- Consumer(s): Frontend `RealtimeVoiceClient`
- Type: HTTP JSON
- Endpoint: GET `/api/realtime/token`
- Request/Input: Origin header used for allowlist; per‑IP rate limit window
- Response/Output: `{ token: string, expires_at: number, model: string, api_base?: string }`
- Errors/Retry/Idempotency: 403 if origin not allowed; 429 if rate limited; 500 if upstream token create fails
- Versioning/Compatibility: Payload compatible with OpenAI Realtime expectations

### Interface: WebRTC Session
- Producer/Owner: Browser `RealtimeVoiceClient`
- Consumer(s): OpenAI Realtime
- Type: WebRTC (audio track + data channel)
- Endpoint/Path: `POST {api_base}/v1/realtime/sessions` for token; SDP exchange via HTTPS; media via RTCPeerConnection
- Errors: Standard WebRTC/SDP failures; UI logs surfaced when Debug is on

## Data Architecture
- Datastores: None
- Schemas: N/A
- Data flows: Ephemeral audio/video to OpenAI; optional image captures as data URLs in conversation context
- Retention and Backup: None; page state only
- Privacy/Security: API key never leaves backend; camera strictly opt‑in; CORS/Origin allowlist per response (ADR‑133)

## Deployment Architecture
- Environments: Local development
- Topology: Two dev servers
  - Backend Flask on `127.0.0.1:${BACKEND_PORT:-5001}`
  - Frontend Vite on `127.0.0.1:${FRONTEND_PORT:-5173}` with proxy to backend
- Release Strategy: N/A (prototype)
- Config/Secrets: `.env` in `backend/`; `ALLOWED_ORIGINS` controls token route; `OPENAI_REALTIME_MODEL` defaults to `gpt-realtime`
- Scaling/HA: N/A

## Observability and Operations
- Logging: Optional structured client logs gated by UI Debug toggle; backend logs warnings on token failures
- Metrics/Tracing: None
- Alerts/Runbooks: N/A

## Security and Compliance
- AuthN/AuthZ: None beyond origin allowlist for token route
- Network: Localhost dev only; outbound HTTPS to OpenAI
- Dependencies: Python `requirements.txt`, Node `package.json` (keep versions current)
- Compliance: No regulated data; ensure no secret logging

## Project Structure (Tree) and Notable Classes
```text
.
  backend/
    app.py                 # Flask app factory and blueprint registration
    config.py              # Central runtime config (dataclass) [ADR-130]
    routes/
      realtime.py          # /api/realtime/token with origin+rate checks
    services/
      openai_tokens.py     # issue_ephemeral_session() via OpenAI API [ADR-132]
    utils/
      rate_limit.py        # SlidingWindowLimiter class [ADR-131]
    tests/
      test_realtime_token.py  # token endpoint tests (origin, rate limit)
      test_rate_limit.py      # limiter behavior tests
      test_openai_tokens.py   # token service tests
      test_imports.py         # package import sanity [ADR-129]
  frontend/
    src/
      routes/
        Hello.tsx          # fetches /api/hello
        RealtimeVoice.tsx  # voice UI (Start/Mute/Stop, Debug, Camera)
      services/
        realtimeClient.ts  # WebRTC client; transcripts; tools; logging
        realtimeLogger.ts  # structured logger with redaction helpers
        sessionConfig.ts   # session settings helpers [ADR-134]
        dcRouter.ts        # event router for DC messages [ADR-136]
        usage.ts           # usage accumulation helpers [ADR-134]
        types.ts           # shared types
        tools/
          captureHandler.ts  # camera capture helper glue
      components/
        CameraPanel.tsx    # camera permission, preview, capture buttons
        ConversationBox.tsx# inline transcript panel
      tools/
        capture_camera.ts  # image capture tool for agent
```

Notable Classes/Files
- `backend/services/openai_tokens.py`: Encapsulates ephemeral session creation; boundary to OpenAI token API.
- `backend/utils/rate_limit.py`: Resettable sliding‑window limiter used by token route.
- `frontend/src/services/realtimeClient.ts`: Core realtime session management; transcripts; tool handling; safety controls.
- `frontend/src/services/dcRouter.ts`: Event normalization/dispatch for DC messages.
- `frontend/src/components/CameraPanel.tsx`: Camera lifecycle and preview.
- `frontend/src/tools/capture_camera.ts`: Cross‑browser camera capture with downscale/throttle.

<!-- ReSpecT v0.1.0 -->

<!-- ReSpecT v0.1.0 -->