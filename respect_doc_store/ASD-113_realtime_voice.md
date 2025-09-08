# ASD-113: Greenfield Web App Scaffold (Realtime Voice) Architecture Summary 2025-09-07
## Overview
This repository is a development-focused, modular monolith that delivers a realtime voice web experience. It combines a Flask backend and a React + Vite + TypeScript frontend, with two reusable packages: a browser client for WebRTC to OpenAI Realtime and a small Python library for minting ephemeral tokens. During development, Vite proxies `/api/*` to the Flask server to avoid CORS issues. A single `startup.sh` script bootstraps the environment and runs both servers locally.

## Purpose and Scope
- Purpose: Provide an authoritative, current summary of the system architecture to support onboarding, design decisions, and implementation planning.
- Scope: The complete repo at root, including `backend/`, `frontend/`, `packages/`, and `startup.sh`. Dev environment only (macOS, localhost). Production build/deploy are out of scope.

## Change Context Since Last ASD
Supersedes ASD-22 (initial scaffold) by incorporating new realtime voice capabilities and related UI and packaging decisions.
- Referenced ADRs:
  - ADR-24 — Realtime architecture and packaging (WebRTC + ephemeral tokens)
  - ADR-75 — Transport: WebRTC Realtime with ephemeral credentials
  - ADR-76 — UI and theme strategy (token-based theming, multi-theme selector)
  - ADR-77 — Automatic turn detection mapping (normal/semantic/disabled)
  - ADR-78 — Voice options and instructions (bundled list; style via instructions)
  - ADR-79 — Routing and page entry (`/voice` is the primary entry)
  - ADR-80 — Privacy and debugging (no transcript persistence; toggleable debug panel)
- Referenced PRDs (from ADR parents): PRD-23, PRD-74

## Architecture Principles and Quality Attributes
- Principles: Separation of concerns, keep client secrets off the browser, incremental complexity, idempotent setup, clear module boundaries.
- Quality Attributes: Developer experience, maintainability, security (ephemeral tokens), observability (minimal but sufficient for dev), performance suitable for local realtime.

## System Modules and Boundaries

### Module: Backend API (Flask)
- Responsibility: Provide the realtime token minting API under `/api/realtime/token` and load runtime configuration. Hosts additional API namespaces under `/api` if/when added.
- Key Entities/Concepts: Flask app factory (`create_app`), blueprint `realtime_bp`.
- Public Interfaces (provided):
  - HTTP JSON: `POST /api/realtime/token` and `GET /api/realtime/token` → `{ token, model, expires_at?, id? }` or `{ error }`.
- Consumed Interfaces (required):
  - OpenAI Realtime Sessions API (server-to-server) for ephemeral token mint.
- Data Owned: None (no DB); environment configuration via `backend/.env` and process env.
- Observability: Logs to stdout; warnings for misconfiguration and upstream HTTP errors.
- Risks/Notes: Requires `OPENAI_API_KEY` in environment; network errors to OpenAI are surfaced as 5xx or 503 to client. TTL clamped to safe range. Dev-only settings; production hardening deferred.

### Module: Frontend App (React + Vite + TypeScript)
- Responsibility: Provide a voice UI at `/voice` that establishes a realtime session (mic → WebRTC) to OpenAI using a backend-minted ephemeral token, with theme, voice, and turn-detection controls.
- Key Entities/Concepts: `src/pages/Voice.tsx`, `src/main.tsx` (redirect `/` → `/voice`), UI components for configuration and debugging.
- Public Interfaces (provided): Static assets in dev via Vite.
- Consumed Interfaces (required): `POST|GET /api/realtime/token` for ephemeral tokens; browser WebRTC APIs.
- Data Owned: UI preferences in `localStorage` under `voice.ui.v2.*` (theme, voice, turn detection, style text, debug).
- Observability: Debug panel (toggleable), browser console logs from client library.
- Risks/Notes: Chrome-first scope; production asset build and deployment strategy TBD.

### Module: Realtime Client Package (`packages/realtime-client`)
- Responsibility: Encapsulate browser logic for establishing and controlling a WebRTC session with OpenAI Realtime using an ephemeral token fetched from the backend. Provide utilities for session updates and audio sink handling.
- Key Entities/Concepts: `webrtc.ts` (session lifecycle), `session.ts` (session.update message builder/sender), `audio.ts` (remote audio sink helper).
- Public Interfaces (provided):
  - `createRealtimeClient(config, handlers)` returning an object with `start/stop/mute/unmute/isMuted/getPeerConnection/getState`.
  - `buildSessionUpdate(...)` and `sendSessionUpdate(pc, update)` for dynamic parameter changes.
- Consumed Interfaces (required):
  - Backend token endpoint; OpenAI Realtime SDP offer/answer exchange.
- Data Owned: In-memory session state only; no persistence.
- Observability: Minimal structured console logs and handler hooks; no PII.
- Risks/Notes: DataChannel name `oai-events`; assumes Realtime API supports `session.update` payloads for voice, instructions, and turn detection parameters.

### Module: Realtime Server Package (`packages/realtime-server`)
- Responsibility: Python helper to mint ephemeral tokens via OpenAI Realtime Sessions API.
- Key Entities/Concepts: `realtime_server.token.mint_ephemeral_realtime_token`.
- Public Interfaces (provided): Python function called by Flask route; returns dict with `client_secret.value`, optional `expires_at`, and `id`.
- Consumed Interfaces (required): OpenAI Realtime Sessions HTTP endpoint.
- Data Owned: None.
- Observability: Logs request outcomes; truncates upstream body in logs for safety.
- Risks/Notes: Requires `OPENAI_API_KEY`; network restrictions or invalid credentials surface as `TokenMintError`.

### Module: Dev Orchestration (`startup.sh`)
- Responsibility: Idempotent environment bootstrap and concurrent process orchestration for Flask (port 5000) and Vite (port 5173).
- Key Entities/Concepts: `uv` virtualenv management (Python 3.11), `npm install`, process lifecycle and cleanup on Ctrl+C.
- Public Interfaces (provided): Shell script `./startup.sh`.
- Consumed Interfaces (required): `uv`, Python 3.11, Node.js/npm, local shell.
- Data Owned: `.venv/`, `frontend/node_modules/`.
- Observability: Console logs; traps signals for graceful shutdown.

## Dependency Graphs
```text
User (Chrome)
   │
   ▼
Frontend (React + Vite) ──fetch token──▶ Backend (Flask /api/realtime/token)
   │                                        │
   │                                        └── OpenAI Realtime Sessions API (mint ephemeral token)
   │
   └─WebRTC offer/answer using ephemeral token─▶ OpenAI Realtime

[startup.sh] boots both servers locally; Vite proxies /api/* to Flask
```

```mermaid
graph TD
  User --> Frontend
  Frontend -->|/api/realtime/token| Backend
  Backend -->|sessions| OpenAI[OpenAI Realtime Sessions]
  Frontend -->|WebRTC via ephemeral token| OpenAI
  Startup[startup.sh] --> Backend
  Startup --> Frontend
```

## Interfaces and Contracts

### Interface: Realtime Token API
- Producer/Owner: Backend API (Flask)
- Consumer(s): Frontend App, Realtime Client package
- Type: HTTP JSON
- Endpoint/Path:
  - `POST /api/realtime/token` (body may include `model?`, `voice?`, `style?`, `ttl?`)
  - `GET /api/realtime/token` (query may include same fields)
- Request/Input: Optional fields as above; `voice` normalized to lowercase; `ttl` clamped to 5..59.
- Response/Output: `{ "token": string, "model": string, "expires_at"?: number, "id"?: string }` or `{ "error": string }`.
- Errors/Retry/Idempotency: `503` for missing server config; `502` for upstream mint failures; callers may retry with backoff.
- Versioning/Compatibility: Dev-only; future versioning via path or header if required.

### Interface: Realtime Session Updates
- Producer/Owner: Frontend/Realt ime Client package
- Consumer(s): OpenAI Realtime via DataChannel `oai-events`
- Type: JSON message over RTCDataChannel
- Message Shape: `{ type: "session.update", mode?, normal?, semantic?, voice?, instructions? }`
  - `mode`: `"normal" | "semantic" | "disabled"`
  - `normal`: `{ threshold?: number, prefixMs?: number, silenceMs?: number }`
  - `semantic`: `{ eagerness?: string }`
- Errors/Retry/Idempotency: Best-effort; resend after reconnect.
- Versioning/Compatibility: Controlled by client library; UI updates use `buildSessionUpdate` helper.

## Data Architecture
- Datastores: None server-side.
- Schemas: N/A.
- Data flows: Ephemeral audio streams over WebRTC; UI preferences persisted in `localStorage` (`voice.ui.v2.*`).
- Retention and Backup: None.
- Privacy/Security: No transcript persistence; debug panel shows transient logs in-memory only.

## Deployment Architecture
- Environments: DEV only.
- Topology: Two local processes on `127.0.0.1` — Flask on port `5000`, Vite on port `5173`.
- Release Strategy: N/A for dev.
- Config/Secrets: `OPENAI_API_KEY` read from env or `backend/.env`; avoid committing secrets. Optional `REALTIME_MODEL`, `REALTIME_VOICE`, `REALTIME_TOKEN_TTL`.
- Scaling/HA: N/A in dev.

## Observability and Operations
- Logging: Flask and Vite logs to console; realtime client emits minimal structured logs to console.
- Metrics: None.
- Tracing: None.
- Alerts/Runbooks: N/A.

## Security and Compliance
- AuthN/AuthZ: None for dev token endpoint; consider adding in production.
- Network: Localhost-only for app servers; outbound HTTPS to OpenAI for token mint.
- Dependencies: Declared in `backend/requirements.txt` and `frontend/package.json`.
- Compliance: Not applicable.

## Project Structure (Tree) and Notable Classes
```text
<root>
  backend/
    app.py                      # Flask app factory; registers /api/realtime blueprint
    routes/
      realtime.py               # GET/POST /api/realtime/token → mints ephemeral token
    requirements.txt            # Flask, requests, python-dotenv
    .env                        # Local dev env (contains OPENAI_API_KEY)
  frontend/
    src/
      main.tsx                  # Redirects / → /voice, renders Voice page
      pages/Voice.tsx           # Voice UI (theme, voice, turn detection, debug panel)
      ui/*.tsx                  # UI components (segmented control, debug panel, etc.)
      state/ui_prefs.ts         # localStorage helpers (namespace voice.ui.v2)
      config/voice_options.json # Bundled voice list
    vite.config.ts              # Alias to packages, dev proxy /api → 127.0.0.1:5000
    index.html                  # App container (#root)
  packages/
    realtime-client/
      src/webrtc.ts             # WebRTC lifecycle + token fetch + SDP exchange
      src/session.ts            # Build/send session.update messages
      src/audio.ts              # Remote audio sink helper
    realtime-server/
      realtime_server/token.py  # Calls OpenAI sessions to mint ephemeral token
  scripts/
    verify.sh                   # Minimal dev verification helper
  startup.sh                    # Bootstraps env, runs Flask and Vite
```

Notable Classes/Files
- `backend/routes/realtime.py`: Flask blueprint for realtime token mint; clamps TTL and normalizes inputs.
- `packages/realtime-server/realtime_server/token.py`: Token mint logic with safe logging and error handling.
- `packages/realtime-client/src/webrtc.ts`: Core client lifecycle and SDP exchange; attaches mic and remote audio.
- `packages/realtime-client/src/session.ts`: Defines `session.update` shape and sender.
- `frontend/src/pages/Voice.tsx`: Orchestrates UI, hotkeys, and live session parameter updates.

<!-- ReSpecT v0.1.0: ASD draft generated in Architecture Summary mode -->

<!-- ReSpecT v0.1.0 -->