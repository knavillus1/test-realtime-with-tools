# Test App: Flask + React/Vite/TS

Quickstart for local development.

## Run
- Ensure Python 3.11+ and Node 20+ are installed.
- From repo root:
  - `chmod +x ./startup.sh`
  - `./startup.sh`

## Defaults
- Backend: `http://localhost:5001` (env `BACKEND_PORT` to override)
- Frontend: `http://localhost:5173` (env `FRONTEND_PORT` to override)
- Frontend proxies `/api/*` requests to the backend (env `VITE_BACKEND_ORIGIN` to override)

## Hello Demo
- Visit `http://localhost:5173/` and click “Hello Demo”
- The `/hello` route fetches `/api/hello` and displays the returned message

## Realtime Voice Demo (WebRTC)
- Copy `backend/.env.example` to `backend/.env` and set `OPENAI_API_KEY`.
- Optional: set `OPENAI_REALTIME_MODEL` (defaults to `gpt-realtime`).
- Start services with `./startup.sh`, then visit `http://localhost:5173/realtime-voice`.
- Click “Start” to grant mic access and begin a realtime session.

Notes:
- The backend mints short-lived ephemeral tokens at `GET /api/realtime/token` and never exposes your long-lived API key.
- Origin allowlist defaults to localhost dev ports; override via `ALLOWED_ORIGINS`.
- Chrome/Safari require a user gesture to start audio playback; use the Start button.

#### Live Transcripts
- The `/realtime-voice` page includes a minimal transcript panel showing both User (mic ASR) and Assistant (captions) text.
- User ASR uses `whisper-1` with server-side VAD; Assistant captions stream during speech and finalize per turn.
- No transcripts are persisted; the Clear button resets the panel.

### Debug Logging (optional)
- The `/realtime-voice` page includes a "Debug" checkbox to print structured logs to the browser console.
- Categories: token fetch, getUserMedia, peer connection events (tracks, ontrack), SDP offer/answer lifecycle, mute toggles, and teardown.
- Safety: tokens and raw SDP are never printed; logs include redacted placeholders or metadata only.
- Default: Debug is OFF on page load and does not persist across reloads. Backend behavior is unchanged.

## Tests
- Run all tests: `./run_tests.sh`
- Backend: `pytest -q backend`
- Frontend: `cd frontend && npx vitest run`

## Backend Config
- Config module: `backend/config.py` provides a `Config` dataclass loaded at app startup.
- Fields:
  - `ALLOWED_ORIGINS`: comma-separated list of allowed origins (e.g., `http://localhost:5173,http://127.0.0.1:5173`).
  - `REALTIME_RATE_WINDOW_SECONDS`: sliding-window length in seconds (default `60`).
  - `REALTIME_RATE_MAX_REQUESTS`: max requests per IP within the window (default `10`).
  - `OPENAI_REALTIME_MODEL`: realtime model name (default `gpt-realtime`).
  - `OPENAI_API_BASE`: API base URL (default `https://api.openai.com`).
- Access: `create_app()` attaches the config object on `app.config["APP_CONFIG"]` and mirrors key values for compatibility.

### CORS Policy (token route)
- Response-specific allowlist: when the request origin is allowed, the response includes `Access-Control-Allow-Origin: <origin>` and `Vary: Origin`.
- No credentials: wildcard with credentials is not used; use explicit allowlist via `ALLOWED_ORIGINS`.
