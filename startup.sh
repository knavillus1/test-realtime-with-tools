#!/usr/bin/env bash
set -Eeuo pipefail

# Idempotent local dev orchestration for backend (Flask) and frontend (Vite React TS)

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

# Configurable ports and origins
: "${BACKEND_PORT:=5001}"
: "${FRONTEND_PORT:=5173}"
# Frontend will use this to proxy to backend if set
: "${VITE_BACKEND_ORIGIN:=http://localhost:${BACKEND_PORT}}"

echo "==> Using BACKEND_PORT=${BACKEND_PORT} FRONTEND_PORT=${FRONTEND_PORT}"
echo "==> Using VITE_BACKEND_ORIGIN=${VITE_BACKEND_ORIGIN}"

have_cmd() { command -v "$1" >/dev/null 2>&1; }

# Ensure uv or fallback to python venv
ensure_python_env() {
  if [ ! -d ".venv" ]; then
    if have_cmd uv; then
      echo "==> Creating venv with uv"
      uv venv .venv
    else
      echo "==> 'uv' not found; creating venv with python3"
      python3 -m venv .venv
    fi
  fi
  # shellcheck disable=SC1091
  source .venv/bin/activate

  if have_cmd uv; then
    echo "==> Installing backend deps with uv"
    uv pip install -r backend/requirements.txt
  else
    echo "==> Installing backend deps with pip"
    python -m pip install --upgrade pip
    python -m pip install -r backend/requirements.txt
  fi
}

ensure_frontend_deps() {
  pushd frontend >/dev/null
  if [ ! -d node_modules ]; then
    echo "==> Installing frontend deps (npm install)"
    npm install
  else
    # Keep it idempotent; install may update if package.json changed
    echo "==> Ensuring frontend deps are up to date (npm install)"
    npm install
  fi
  popd >/dev/null
}

start_backend() {
  echo "==> Starting backend on :${BACKEND_PORT}"
  # Default allowlist to current dev frontend origins if not provided
  local DEFAULT_ALLOWED="http://localhost:${FRONTEND_PORT},http://127.0.0.1:${FRONTEND_PORT}"
  ALLOWED_ORIGINS="${ALLOWED_ORIGINS:-${DEFAULT_ALLOWED}}" \
    BACKEND_PORT="${BACKEND_PORT}" \
    .venv/bin/python backend/app.py &
  BACKEND_PID=$!
  echo "==> Backend PID ${BACKEND_PID}"
}

start_frontend() {
  echo "==> Starting frontend on :${FRONTEND_PORT}"
  pushd frontend >/dev/null
  BACKEND_PORT="${BACKEND_PORT}" VITE_BACKEND_ORIGIN="${VITE_BACKEND_ORIGIN}" npm run dev -- --port "${FRONTEND_PORT}" &
  FRONTEND_PID=$!
  popd >/dev/null
  echo "==> Frontend PID ${FRONTEND_PID}"
}

cleanup() {
  echo "\n==> Shutting down..."
  set +e
  if [ -n "${FRONTEND_PID:-}" ] && kill -0 "${FRONTEND_PID}" 2>/dev/null; then
    kill "${FRONTEND_PID}" 2>/dev/null || true
    wait "${FRONTEND_PID}" 2>/dev/null || true
  fi
  if [ -n "${BACKEND_PID:-}" ] && kill -0 "${BACKEND_PID}" 2>/dev/null; then
    kill "${BACKEND_PID}" 2>/dev/null || true
    wait "${BACKEND_PID}" 2>/dev/null || true
  fi
}

trap cleanup INT TERM EXIT

main() {
  ensure_python_env
  ensure_frontend_deps
  start_backend
  start_frontend
  echo "==> Services running. Press Ctrl-C to stop."
  # Wait on both children
  wait
}

main "$@"
