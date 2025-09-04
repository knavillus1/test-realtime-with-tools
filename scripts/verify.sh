#!/usr/bin/env bash
set -euo pipefail

echo "[verify] Checking backend endpoint..."
BACKEND_JSON=$(curl -fsS http://127.0.0.1:5000/api/hello) || {
  echo "[verify] Backend check failed" >&2
  exit 1
}
echo "$BACKEND_JSON"

echo "[verify] Checking Vite proxy endpoint..."
PROXY_JSON=$(curl -fsS http://127.0.0.1:5173/api/hello) || {
  echo "[verify] Proxy check failed" >&2
  exit 1
}
echo "$PROXY_JSON"

echo "[verify] All checks passed. Visit http://127.0.0.1:5173 to see the UI."
