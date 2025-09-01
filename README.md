# Test App: Flask + React/Vite Scaffold

This repository contains a minimal full‑stack scaffold:
- Backend: Flask (`backend/`)
- Frontend: React + Vite (`frontend/`)
- Dev runner: `startup.sh` (idempotent)

## Prerequisites
- Python 3.11+
- Node.js 18+
- `uv` package manager (https://github.com/astral-sh/uv#installation)

## Quickstart
```
# From repo root
./startup.sh
```
What it does:
- Ensures `.venv/` exists, activates it
- Installs backend deps with `uv pip install -e backend`
- Installs frontend deps (`npm ci` if lockfile present, else `npm install`)
- Starts Flask at `http://127.0.0.1:5000` and Vite at `http://localhost:5173`

## URLs
- Backend health: `http://127.0.0.1:5000/api/health`
- Backend hello: `http://127.0.0.1:5000/api/hello`
- Frontend: `http://localhost:5173`

## Repo Layout
```
backend/              # Flask app (app.py, pyproject.toml)
frontend/             # React + Vite app (TypeScript)
startup.sh            # Idempotent dev setup and runner
respect_doc_store/    # ReSpecT artifacts
```

## Troubleshooting
- Missing `uv`:
  - Install from https://github.com/astral-sh/uv#installation
  - Re‑run `./startup.sh`
- Missing Node/npm:
  - Install Node.js 18+ from https://nodejs.org
  - Re‑run `./startup.sh`
- Port in use (5000 or 5173):
  - Stop other processes using those ports, or edit env vars `HOST`/`PORT` in `backend/.env` (copy from `.env.example`) and update `frontend/vite.config.ts` if needed
- Logs:
  - Backend: `.venv/backend.log`
  - Frontend: `.venv/frontend.log`

## Notes
- `startup.sh` is safe to re‑run; it won’t recreate the venv unnecessarily and dependency installs are idempotent.
- The frontend dev server proxies `/api` to `http://127.0.0.1:5000` during development.
