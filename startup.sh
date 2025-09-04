#!/usr/bin/env bash
set -euo pipefail

# Resolve repo root (directory of this script)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
cd "$SCRIPT_DIR"

echo "[startup] Greenfield dev startup initializing..."

# Ensure uv is installed
if ! command -v uv >/dev/null 2>&1; then
  echo "[startup] 'uv' not found. Attempting installation..."
  if command -v brew >/dev/null 2>&1; then
    brew install uv || true
  else
    # Official install script from Astral
    curl -LsSf https://astral.sh/uv/install.sh | sh || true
    # Try to add common install locations to PATH for this session
    export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"
  fi
fi

if ! command -v uv >/dev/null 2>&1; then
  echo "[startup] ERROR: 'uv' is still not available. Please install it and re-run."
  exit 1
fi

# Create or reuse Python 3.11 virtualenv
if [[ ! -d .venv ]]; then
  echo "[startup] Creating Python 3.11 virtualenv with uv..."
  uv venv -p 3.11 .venv
else
  echo "[startup] Reusing existing virtualenv .venv"
fi

echo "[startup] Activating virtualenv..."
source .venv/bin/activate

echo "[startup] Installing backend Python dependencies..."
uv pip install -r backend/requirements.txt

# Verify node + npm availability
if ! command -v node >/dev/null 2>&1; then
  echo "[startup] ERROR: Node.js is required (install from https://nodejs.org)."
  exit 1
fi
if ! command -v npm >/dev/null 2>&1; then
  echo "[startup] ERROR: npm is required (usually included with Node.js)."
  exit 1
fi

echo "[startup] Installing frontend dependencies (npm install)..."
(cd frontend && npm install)

# Launch backend (Flask) and frontend (Vite) concurrently
echo "[startup] Starting Flask (http://127.0.0.1:5000) and Vite (http://127.0.0.1:5173)..."

# Configure Flask environment
export FLASK_APP=backend.app
export FLASK_DEBUG=1

flask run --host 127.0.0.1 --port 5000 &
FLASK_PID=$!

(cd frontend && npm run dev) &
VITE_PID=$!

cleanup() {
  echo "\n[startup] Caught signal. Stopping dev servers..."
  # Attempt graceful shutdown
  if kill -0 "$VITE_PID" >/dev/null 2>&1; then
    kill "$VITE_PID" || true
    wait "$VITE_PID" 2>/dev/null || true
  fi
  if kill -0 "$FLASK_PID" >/dev/null 2>&1; then
    kill "$FLASK_PID" || true
    wait "$FLASK_PID" 2>/dev/null || true
  fi
  echo "[startup] Done."
}

trap cleanup INT TERM

echo "[startup] Press Ctrl+C to stop both servers."

# Wait for both processes
wait "$FLASK_PID" "$VITE_PID"

