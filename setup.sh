#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
VENV_DIR="$ROOT_DIR/.venv"
BACKEND_PID_FILE="$BACKEND_DIR/devserver.pid"
FRONTEND_PID_FILE="$FRONTEND_DIR/devserver.pid"

echo "==> Test App setup starting"
echo "ROOT: $ROOT_DIR"

have_cmd() { command -v "$1" >/dev/null 2>&1; }
is_running() { local pid_file="$1"; [[ -f "$pid_file" ]] && kill -0 "$(cat "$pid_file" 2>/dev/null)" 2>/dev/null; }

if ! have_cmd uv; then
  echo "[!] The 'uv' tool is not installed."
  echo "    Install instructions: https://docs.astral.sh/uv/getting-started/installation/"
  echo "    Example (macOS/Homebrew): brew install astral-sh/tap/uv"
  echo "    Example (Linux via pipx): pipx install uv"
  echo "Exiting gracefully without error."
  exit 0
fi

echo "==> Ensuring Python venv via uv"
uv venv "$VENV_DIR"
source "$VENV_DIR/bin/activate"

echo "==> Installing backend dependencies"
uv pip install -r "$BACKEND_DIR/requirements.txt"

echo "==> Installing frontend dependencies"
pushd "$FRONTEND_DIR" >/dev/null
if [[ ! -d node_modules ]]; then
  if have_cmd npm; then
    npm install
  else
    echo "[!] npm not found. Please install Node.js 18+ and rerun."
    popd >/dev/null
    exit 0
  fi
else
  echo "node_modules already present; skipping npm install"
fi
popd >/dev/null

mkdir -p "$BACKEND_DIR" "$FRONTEND_DIR"

echo "==> Starting dev servers (idempotent)"

# Flask backend
if is_running "$BACKEND_PID_FILE"; then
  echo "Flask already running (PID $(cat "$BACKEND_PID_FILE")); skipping start"
else
  echo "Starting Flask on http://localhost:5000"
  (
    cd "$BACKEND_DIR"
    # Use uv to run Flask within the venv
    nohup uv run python -m flask --app app run --host 127.0.0.1 --port 5000 > "$BACKEND_DIR/flask.dev.log" 2>&1 &
    echo $! > "$BACKEND_PID_FILE"
  )
fi

# Vite frontend
if is_running "$FRONTEND_PID_FILE"; then
  echo "Vite already running (PID $(cat "$FRONTEND_PID_FILE")); skipping start"
else
  if have_cmd npm; then
    echo "Starting Vite on http://localhost:5173"
    (
      cd "$FRONTEND_DIR"
      nohup npm run dev > "$FRONTEND_DIR/vite.dev.log" 2>&1 &
      echo $! > "$FRONTEND_PID_FILE"
    )
  else
    echo "[!] npm not found. Cannot start frontend dev server."
  fi
fi

cat <<EOF

==> Setup complete
Backend: http://localhost:5000/api/health
Frontend: http://localhost:5173/

To stop servers:
  kill \$(cat "$BACKEND_PID_FILE" 2>/dev/null || true) 2>/dev/null || true
  kill \$(cat "$FRONTEND_PID_FILE" 2>/dev/null || true) 2>/dev/null || true

Logs:
  Backend: $BACKEND_DIR/flask.dev.log
  Frontend: $FRONTEND_DIR/vite.dev.log

Re-run ./setup.sh safely anytime.
EOF

