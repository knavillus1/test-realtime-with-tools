from __future__ import annotations

import os
import time
from contextlib import contextmanager

import types

import pytest


@contextmanager
def temp_env(**kwargs):
    old = {k: os.environ.get(k) for k in kwargs}
    try:
        for k, v in kwargs.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        yield
    finally:
        for k, v in old.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v


def make_app(monkeypatch, allowed_origins: str = "*"):
    # Ensure app imports load our env
    with temp_env(ALLOWED_ORIGINS=allowed_origins):
        from backend.app import create_app  # type: ignore
        app = create_app()

        # Ensure rate limiter is reset per test for determinism
        from backend.routes import realtime as realtime_mod  # type: ignore
        cfg = app.config["APP_CONFIG"]
        realtime_mod.reset_rate_limiter(
            window_seconds=cfg.REALTIME_RATE_WINDOW_SECONDS,
            max_requests=cfg.REALTIME_RATE_MAX_REQUESTS,
        )

        # Monkeypatch token issuance to avoid network
        from backend.services import openai_tokens as ot  # type: ignore

        def fake_issue_ephemeral_session(*_args, **_kwargs):
            return "test_token", int(time.time()) + 60

        monkeypatch.setattr(ot, "issue_ephemeral_session", fake_issue_ephemeral_session)
        return app


def test_token_success_with_allowed_origin(monkeypatch):
    app = make_app(monkeypatch, allowed_origins="http://localhost:5173")
    client = app.test_client()
    r = client.get("/api/realtime/token", headers={"Origin": "http://localhost:5173"})
    assert r.status_code == 200
    data = r.get_json()
    assert data and data.get("token") == "test_token"
    assert isinstance(data.get("expires_at"), int)
    # CORS headers are response-specific and vary by origin
    assert r.headers.get("Access-Control-Allow-Origin") == "http://localhost:5173"
    assert r.headers.get("Vary") == "Origin"


def test_token_forbidden_origin(monkeypatch):
    app = make_app(monkeypatch, allowed_origins="http://example.com")
    client = app.test_client()
    r = client.get("/api/realtime/token", headers={"Origin": "http://localhost:5173"})
    assert r.status_code == 403


def test_rate_limited(monkeypatch):
    with temp_env(REALTIME_RATE_WINDOW_SECONDS="60", REALTIME_RATE_MAX_REQUESTS="2"):
        app = make_app(monkeypatch, allowed_origins="*")
        client = app.test_client()
        h = {"Origin": "http://localhost:5173"}
        assert client.get("/api/realtime/token", headers=h).status_code == 200
        assert client.get("/api/realtime/token", headers=h).status_code == 200
        # Third should be limited
        r3 = client.get("/api/realtime/token", headers=h)
        assert r3.status_code == 429
