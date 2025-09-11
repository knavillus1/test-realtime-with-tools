#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

echo "==> Running backend tests (pytest)"
BACKEND_STATUS=0
if [ -x .venv/bin/python ]; then
  .venv/bin/python -m pytest -q backend || BACKEND_STATUS=$?
else
  if command -v python3 >/dev/null 2>&1; then
    python3 -m pytest -q backend || BACKEND_STATUS=$?
  else
    echo "python interpreter not found" >&2
    BACKEND_STATUS=127
  fi
fi

echo "==> Running frontend tests (vitest)"
FRONTEND_STATUS=0
pushd frontend >/dev/null
if [ -f package.json ]; then
  npx -y vitest run --environment=jsdom || FRONTEND_STATUS=$?
fi
popd >/dev/null

if [ "$BACKEND_STATUS" -eq 0 ] && [ "$FRONTEND_STATUS" -eq 0 ]; then
  echo "==> All tests passed"
  exit 0
fi

echo "==> Test failures: backend=${BACKEND_STATUS} frontend=${FRONTEND_STATUS}"
exit 1
