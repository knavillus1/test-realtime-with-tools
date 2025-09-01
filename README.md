# Greenfield Monorepo (Flask API + React/Vite UI)

This repository contains a minimal monorepo with:
- A Python Flask backend exposing `GET /api/hello` that returns a hello message.
- A React + Vite frontend that fetches and displays the backend message.
- An idempotent `startup.sh` script (to be added) that sets up dependencies with `uv` and starts both services.

## Structure
- `backend/` — Flask app managed with `uv` (virtual env and deps)
- `frontend/` — React app managed with `npm`
- `startup.sh` — One-click setup and run script (added in later tasks)

## Ports
- API: `http://localhost:8000`
- UI: `http://localhost:5173`

## Quickstart
Once `startup.sh` is present (added in TASK-14), run:

```bash
chmod +x startup.sh
./startup.sh
```

This installs dependencies and starts both servers. Press Ctrl-C to stop.

## Troubleshooting
- Ports: If `8000` is busy, the backend auto-selects the next available port and logs it; set `PORT` to override. Set `UI_PORT` to change the frontend dev server port.
- CORS: The backend allows `http://localhost:5173` during development. If you change the UI port, update `frontend` and/or backend CORS origin as needed.
- Node: The startup script requires Node.js ≥ 20. If missing and `nvm` is installed, it will attempt to install/use an appropriate Node version; otherwise it prints guidance.
- Python: Ensure Python 3.12+ is available.

## Environment variables
- `PORT`: Backend port (default 8000; script auto-selects if busy)
- `UI_PORT`: Frontend dev server port (default 5173)
