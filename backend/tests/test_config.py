from __future__ import annotations

import os
from contextlib import contextmanager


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


def test_app_attaches_config_and_parses_env():
    with temp_env(
        ALLOWED_ORIGINS="http://a.test,http://b.test",
        REALTIME_RATE_WINDOW_SECONDS="42",
        REALTIME_RATE_MAX_REQUESTS="7",
        OPENAI_REALTIME_MODEL="custom-model",
        OPENAI_API_BASE="https://api.example.com",
    ):
        from backend.app import create_app  # type: ignore

        app = create_app()
        cfg = app.config.get("APP_CONFIG")
        assert cfg is not None

        assert set(cfg.ALLOWED_ORIGINS) == {"http://a.test", "http://b.test"}
        assert cfg.REALTIME_RATE_WINDOW_SECONDS == 42
        assert cfg.REALTIME_RATE_MAX_REQUESTS == 7
        assert cfg.OPENAI_REALTIME_MODEL == "custom-model"
        assert cfg.OPENAI_API_BASE == "https://api.example.com"

        # Mirrored keys maintained for compatibility
        assert app.config["ALLOWED_ORIGINS"] == "http://a.test,http://b.test"
        assert app.config["REALTIME_RATE_WINDOW_SECONDS"] == 42
        assert app.config["REALTIME_RATE_MAX_REQUESTS"] == 7

