#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR=$(cd "$(dirname "$0")" && pwd)
cd "$ROOT_DIR"

function need() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "[startup] Missing required tool: $1" >&2
    return 1
  fi
}

echo "[startup] Starting dev environment setup..."

# Check prerequisites
if ! need uv; then
  echo "[startup] Install uv: https://github.com/astral-sh/uv#installation" >&2
  exit 1
fi
need node || { echo "[startup] Install Node.js 18+ from https://nodejs.org" >&2; exit 1; }
need npm || { echo "[startup] npm not found; ensure Node installed correctly" >&2; exit 1; }

# Python virtualenv
if [[ ! -d .venv ]]; then
  echo "[startup] Creating Python venv (.venv) via uv..."
  uv venv
else
  echo "[startup] Reusing existing Python venv (.venv)"
fi

# shellcheck source=/dev/null
source .venv/bin/activate

echo "[startup] Installing backend dependencies via uv (idempotent)..."
uv pip install -e backend >/dev/null

# Frontend deps
echo "[startup] Installing frontend dependencies (idempotent)..."
if [[ -f frontend/package-lock.json ]]; then
  (cd frontend && npm ci >/dev/null)
else
  (cd frontend && npm install >/dev/null)
fi

# Run processes with cleanup
BACKEND_LOG=.venv/backend.log
FRONTEND_LOG=.venv/frontend.log
rm -f "$BACKEND_LOG" "$FRONTEND_LOG" || true

function cleanup() {
  echo "\n[startup] Stopping services..."
  [[ -n "${BACKEND_PID:-}" ]] && kill "$BACKEND_PID" >/dev/null 2>&1 || true
  [[ -n "${FRONTEND_PID:-}" ]] && kill "$FRONTEND_PID" >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

echo "[startup] Launching Flask backend on http://127.0.0.1:5000"
HOST=127.0.0.1 PORT=5000 python backend/app.py >"$BACKEND_LOG" 2>&1 &
BACKEND_PID=$!

echo "[startup] Launching Vite dev server on http://localhost:5173"
(cd frontend && npm run dev >"$FRONTEND_LOG" 2>&1 & echo $! >../.venv/frontend.pid)
FRONTEND_PID=$(cat .venv/frontend.pid)

cat <<INFO

[startup] Dev environment is running
  Backend:  http://127.0.0.1:5000
  API:      http://127.0.0.1:5000/api/health
  Frontend: http://localhost:5173

Logs:
  Backend log:  $BACKEND_LOG
  Frontend log: $FRONTEND_LOG

Press Ctrl-C to stop both.
INFO

wait

