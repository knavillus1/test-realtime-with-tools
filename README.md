# Test App (Flask + Vite)

A minimal demo app with a Flask backend and a React + Vite frontend.

## Prerequisites
- Python 3.11+
- Node.js 18+
- uv (recommended): https://docs.astral.sh/uv/getting-started/installation/

## Quick Start

```
./setup.sh
```

If `uv` is not installed, the script prints installation instructions and exits without error.

## What it does
- Creates/reuses a Python virtualenv with `uv`
- Installs backend dependencies from `backend/requirements.txt`
- Runs `npm install` in `frontend/`
- Starts Flask on http://localhost:5000 and Vite on http://localhost:5173

## Verify
- Backend: `curl http://localhost:5000/api/health` → `{ "status": "ok" }`
- Frontend: Visit http://localhost:5173 → page shows "Hello, World!" and backend status

## Stop servers
```
kill $(cat backend/devserver.pid 2>/dev/null || true) 2>/dev/null || true
kill $(cat frontend/devserver.pid 2>/dev/null || true) 2>/dev/null || true
```

Re-run `./setup.sh` at any time; it is idempotent.
