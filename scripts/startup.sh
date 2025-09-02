#!/usr/bin/env bash
set -euo pipefail

# Unified local dev startup for Flask (backend) + Vite React (frontend)
#
# OS Support:
#   - macOS and Linux are supported natively
#   - Windows developers should use WSL (e.g., Ubuntu) and run this script inside WSL
#
# Prerequisites:
#   - python3 (3.11+ recommended) and venv module
#   - node >= 18 and npm
#
# Usage:
#   chmod +x scripts/startup.sh
#   ./scripts/startup.sh
#
# Environment Variables:
#   APP_BACKEND_PORT   Port for Flask backend (default: 5001)
#   APP_FRONTEND_PORT  Port for Vite dev server (default: 5173)
#
# Behavior:
#   - Creates/uses Python venv at backend/.venv
#   - Installs Python and Node dependencies idempotently
#   - Starts backend and frontend concurrently
#   - Press Ctrl+C to stop both; ports are freed on exit

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"
BACKEND_DIR="$PROJECT_ROOT/backend"
FRONTEND_DIR="$PROJECT_ROOT/frontend"

BACKEND_PORT="${APP_BACKEND_PORT:-5001}"
FRONTEND_PORT="${APP_FRONTEND_PORT:-5173}"

info() { echo -e "[info] $*"; }
warn() { echo -e "[warn] $*" >&2; }
die() { echo -e "[error] $*" >&2; exit 1; }

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "Missing dependency: $1"
}

preflight() {
  info "Preflight checks"
  require_cmd python3
  require_cmd pip3 || true  # Prefer python -m pip below
  require_cmd node
  require_cmd npm
}

setup_python() {
  info "Setting up Python env in $BACKEND_DIR/.venv"
  if [[ ! -d "$BACKEND_DIR/.venv" ]]; then
    python3 -m venv "$BACKEND_DIR/.venv"
  fi

  # shellcheck disable=SC1091
  source "$BACKEND_DIR/.venv/bin/activate"
  python -m pip install --upgrade pip >/dev/null
  if [[ -f "$BACKEND_DIR/requirements.txt" ]]; then
    python -m pip install -r "$BACKEND_DIR/requirements.txt"
  fi
}

setup_node() {
  info "Installing Node deps in $FRONTEND_DIR (idempotent)"
  pushd "$FRONTEND_DIR" >/dev/null
  if [[ -f package-lock.json ]]; then
    npm ci
  else
    npm install
  fi
  popd >/dev/null
}

start_backend() {
  info "Starting Flask backend on http://localhost:$BACKEND_PORT"
  (
    cd "$PROJECT_ROOT"
    APP_BACKEND_PORT="$BACKEND_PORT" "$BACKEND_DIR/.venv/bin/python" "$BACKEND_DIR/app.py"
  ) &
  BACKEND_PID=$!
  info "Backend PID: $BACKEND_PID"
}

start_frontend() {
  info "Starting Vite frontend on http://localhost:$FRONTEND_PORT"
  (
    cd "$FRONTEND_DIR"
    APP_BACKEND_PORT="$BACKEND_PORT" APP_FRONTEND_PORT="$FRONTEND_PORT" npm run dev
  ) &
  FRONTEND_PID=$!
  info "Frontend PID: $FRONTEND_PID"
}

shutdown() {
  warn "Shutting down..."
  [[ -n "${FRONTEND_PID:-}" ]] && kill "$FRONTEND_PID" 2>/dev/null || true
  [[ -n "${BACKEND_PID:-}" ]] && kill "$BACKEND_PID" 2>/dev/null || true
  wait "${FRONTEND_PID:-}" 2>/dev/null || true
  wait "${BACKEND_PID:-}" 2>/dev/null || true
  info "Stopped."
}

main() {
  preflight
  setup_python
  setup_node

  trap shutdown INT TERM
  start_backend
  start_frontend

  info ""
  info "Services running:"
  info "  Backend : http://localhost:$BACKEND_PORT/api/hello"
  info "  Frontend: http://localhost:$FRONTEND_PORT"
  info "Press Ctrl+C to stop both."

  # Wait on child processes
  wait
}

main "$@"
