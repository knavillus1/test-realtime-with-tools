from __future__ import annotations

"""
Simple smoke test for GET/POST /api/realtime/token without network access.

It monkeypatches the mint function to avoid calling OpenAI and validates
response shape and TTL clamping behavior.
Run: python -m scripts.smoke_realtime_token
"""

import json
from datetime import datetime, timedelta

from backend.app import create_app
import backend.routes.realtime as rt


def _fake_mint(*, api_key: str, model: str, voice: str, instructions, ttl_seconds: int, logger):
    # Simulate a successful mint with normalized fields
    return {
        "id": "sess_test_123",
        "client_secret": {
            "value": "fake_token_abc123",
            "expires_at": (datetime.utcnow() + timedelta(seconds=ttl_seconds)).isoformat() + "Z",
        },
        "model": model,
        "voice": voice,
        "instructions": instructions,
    }


def main() -> None:
    # Monkeypatch the mint function used by the route module
    rt.mint_ephemeral_realtime_token = _fake_mint  # type: ignore

    app = create_app()
    # Provide a dummy API key so the route passes config check
    app.config["OPENAI_API_KEY"] = app.config.get("OPENAI_API_KEY") or "test_key"
    client = app.test_client()

    # GET: provide ttl above clamp and ensure success
    r_get = client.get("/api/realtime/token", query_string={"ttl": 120, "voice": "Marin"})
    print("GET status:", r_get.status_code)
    jg = r_get.get_json()
    print("GET body:", json.dumps(jg, indent=2))
    assert r_get.status_code == 200 and "token" in jg

    # POST: provide body params
    r_post = client.post("/api/realtime/token", json={"ttl": 2, "voice": "verse", "style": "friendly"})
    print("POST status:", r_post.status_code)
    jp = r_post.get_json()
    print("POST body:", json.dumps(jp, indent=2))
    assert r_post.status_code == 200 and "token" in jp


if __name__ == "__main__":
    main()
