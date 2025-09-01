# Backend (Flask)

A minimal Flask API that serves a hello message at `GET /api/hello`.

## Setup with uv

From the repo root:

```bash
cd backend
uv sync
uv run python app.py
```

By default the app listens on port `8000`.

## Endpoints
- `GET /api/hello` → `{ "message": "Hello from backend" }`

## CORS
CORS is enabled for `http://localhost:5173` during development so the frontend can fetch the API.

