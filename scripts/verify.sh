#!/usr/bin/env bash
set -euo pipefail

echo "[verify] Starting basic checks..."

# Check frontend dev server responds on the root path
if curl -fsSI http://127.0.0.1:5173 >/dev/null; then
  echo "[verify] Frontend is reachable on :5173"
else
  echo "[verify] Frontend not reachable on :5173" >&2
  exit 1
fi

echo "[verify] Checks passed. Visit http://127.0.0.1:5173 to see the UI."
