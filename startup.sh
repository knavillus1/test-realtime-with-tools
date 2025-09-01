#!/usr/bin/env bash
set -euo pipefail

# Monorepo one-click startup script
# - Ensures uv is installed
# - Sets up backend Python venv + deps
# - Installs frontend deps
# - Runs backend and frontend concurrently with clean shutdown

ROOT_DIR=$(cd "$(dirname "$0")" && pwd)
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

API_PORT="${PORT:-8000}"
UI_PORT="${UI_PORT:-5173}"

log() { printf "[startup] %s\n" "$*"; }
err() { printf "[startup][error] %s\n" "$*" >&2; }

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || return 1
}

ensure_uv() {
  if need_cmd uv; then
    log "uv present: $(uv --version 2>/dev/null || echo ok)"
    return 0
  fi
  log "uv not found. Attempting installation..."
  if need_cmd curl; then
    # Official installer
    curl -LsSf https://astral.sh/uv/install.sh | sh
    # shellcheck disable=SC1091
    [ -f "$HOME/.cargo/env" ] && source "$HOME/.cargo/env" || true
  else
    err "curl not available; please install uv manually: https://docs.astral.sh/uv/"
    exit 1
  fi
  if ! need_cmd uv; then
    err "uv installation failed; please install manually."
    exit 1
  fi
}

backend_setup() {
  log "Setting up backend with uv..."
  cd "$BACKEND_DIR"
  uv sync
}

frontend_setup() {
  log "Installing frontend deps..."
  cd "$FRONTEND_DIR"
  # Ensure Node.js >= 20
  if need_cmd node; then
    NODE_VER=$(node -v 2>/dev/null || echo "v0.0.0")
    NODE_MAJOR=$(echo "$NODE_VER" | sed -E 's/v([0-9]+).*/\1/')
    if [ -n "$NODE_MAJOR" ] && [ "$NODE_MAJOR" -lt 20 ]; then
      log "Detected Node $NODE_VER (<20). Attempting to use nvm..."
      use_nvm
    fi
  else
    log "Node.js not found. Attempting to use nvm..."
    use_nvm
  fi

  if ! need_cmd npm; then
    err "npm is not available. Please install Node.js (>=20) or nvm."
    exit 1
  fi

  if [ -f package-lock.json ]; then
    npm ci || npm install
  else
    npm install
  fi
}

run_services() {
  log "Starting services..."

  # Start backend
  cd "$BACKEND_DIR"
  PORT="$API_PORT" uv run python app.py &
  BACKEND_PID=$!
  log "Backend PID: $BACKEND_PID (http://localhost:$API_PORT)"

  # Start frontend
  cd "$FRONTEND_DIR"
  npm run dev -- --port "$UI_PORT" &
  FRONTEND_PID=$!
  log "Frontend PID: $FRONTEND_PID (http://localhost:$UI_PORT)"

  log "Services running. Press Ctrl-C to stop."

  trap 'log "Stopping..."; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true; wait $BACKEND_PID $FRONTEND_PID 2>/dev/null || true; log "Stopped."' INT TERM
  wait $BACKEND_PID $FRONTEND_PID
}

use_nvm() {
  # Try loading nvm if available
  if [ -s "$HOME/.nvm/nvm.sh" ]; then
    # shellcheck disable=SC1090
    . "$HOME/.nvm/nvm.sh"
  elif [ -s "/usr/local/opt/nvm/nvm.sh" ]; then
    # shellcheck disable=SC1091
    . "/usr/local/opt/nvm/nvm.sh"
  fi

  if need_cmd nvm; then
    log "Using nvm to install/use Node 20 LTS..."
    nvm install --lts="Hydrogen" >/dev/null 2>&1 || nvm install 20
    nvm use --lts="Hydrogen" >/dev/null 2>&1 || nvm use 20
  else
    err "nvm not found. Please install Node.js >= 20 (https://nodejs.org) or nvm (https://github.com/nvm-sh/nvm)."
    exit 1
  fi
}

main() {
  log "One-click startup initializing..."
  ensure_uv
  backend_setup
  frontend_setup
  run_services
}

main "$@"
