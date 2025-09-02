# Greenfield Monorepo: Flask + React (Vite)

A simple monorepo for a Flask backend and a Vite + React frontend with a single startup script for local development.

## Quick Start

- Prerequisites: `python3` (3.11+), `node` (>=18), `npm`.
- Clone this repo and from the repo root run:

```
chmod +x scripts/startup.sh
./scripts/startup.sh
```

- Expected URLs:
  - Backend: `http://localhost:5001/api/hello`
  - Frontend: `http://localhost:5173`

- Verify:
  - Backend: `curl http://localhost:5001/api/hello` should return `{ "message": "Hello, World!" }`
  - Frontend: open `http://localhost:5173` in a browser; it should display `Hello, World!`

## Configuration

- Ports are configurable via environment variables:
  - `APP_BACKEND_PORT` (default `5001`)
  - `APP_FRONTEND_PORT` (default `5173`)

For example:

```
APP_BACKEND_PORT=6001 APP_FRONTEND_PORT=5174 ./scripts/startup.sh
```

## OS Support

- macOS and Linux are supported.
- On Windows, use WSL (e.g., Ubuntu) and run the script inside the WSL shell. Ensure `python3`, `node`, and `npm` are installed within WSL.

## Repo Layout

- `backend/` — Flask app (`/api/hello`) and virtualenv (`backend/.venv`).
- `frontend/` — Vite + React app; dev server proxies `/api` to the backend.
- `scripts/startup.sh` — Orchestrates environment setup and starts both services.

