# Greenfield Web App Scaffold

A minimal scaffold with a Flask backend and a React + Vite + TypeScript frontend. Development is orchestrated by `startup.sh` on macOS.

## Environment Targets
- OS: macOS (zsh or bash)
- Python: 3.11 managed by `uv`
- Node.js: LTS (includes `npm`)
- Ports: backend `5000`, frontend `5173`

## Getting Started
1. Make the startup script executable:
   - `chmod +x startup.sh`
2. Start both servers:
   - `./startup.sh`
3. Open the app:
   - Visit `http://127.0.0.1:5173`

## What It Does
- Installs `uv` if not present
- Creates/uses virtualenv at `.venv` with Python 3.11
- Installs backend deps from `backend/requirements.txt`
- Installs frontend deps with `npm install`
- Runs Flask on `127.0.0.1:5000` and Vite on `127.0.0.1:5173`
- Proxies `/api/*` from Vite to Flask to avoid CORS in dev
- Traps Ctrl+C to gracefully stop both servers

## Verifying Integration
- Backend direct: `curl -s http://127.0.0.1:5000/api/hello`
- Via Vite proxy: `curl -s http://127.0.0.1:5173/api/hello`
- UI: Visit `http://127.0.0.1:5173` and confirm the message renders
- Optional helper: `bash scripts/verify.sh`

## Troubleshooting
- Command not found `uv`:
  - Re-run `./startup.sh` or install manually: https://docs.astral.sh/uv/
- Wrong Python version in `.venv`:
  - Remove `.venv` and re-run `./startup.sh`
- Node or npm missing:
  - Install Node.js LTS from https://nodejs.org
- Port conflicts (5000/5173):
  - Stop other processes or modify ports in `frontend/vite.config.ts` / `startup.sh`

## Notes
- Windows is out of scope for this scaffold
- This is a development setup; production builds/deployment are out of scope

