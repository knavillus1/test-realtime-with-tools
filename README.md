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

