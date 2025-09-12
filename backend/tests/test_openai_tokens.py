from __future__ import annotations

import json
import time
from typing import Any, Dict

import pytest

from backend.services import openai_tokens as ot  # type: ignore


def test_issue_ephemeral_session_uses_injected_http():
    def http_post(_url: str, _payload: Dict[str, Any], _headers: Dict[str, str]) -> Dict[str, Any]:
        return {
            "client_secret": {"value": "ephemeral", "expires_at": int(time.time()) + 60}
        }

    token, exp = ot.issue_ephemeral_session(api_key="k", http_post=http_post)
    assert token == "ephemeral"
    assert isinstance(exp, int) and exp > int(time.time())


def test_http_post_json_retry_backoff_calls_sleep(monkeypatch):
    delays: list[float] = []
    calls = {"n": 0}

    def http(_url: str, _data: bytes, _headers: Dict[str, str]) -> bytes:
        calls["n"] += 1
        if calls["n"] < 3:
            raise RuntimeError("boom")
        return json.dumps({"ok": True}).encode("utf-8")

    def sleeper(d: float) -> None:
        delays.append(d)

    res = ot._http_post_json("http://example", {"a": 1}, {"h": "v"}, http_func=http, sleep_func=sleeper)
    assert res == {"ok": True}
    # Two failures -> two sleeps with increasing delay
    assert len(delays) == 2
    assert delays[0] < delays[1]


def test_issue_ephemeral_session_permanent_failure():
    def http_post(_url: str, _payload: Dict[str, Any], _headers: Dict[str, str]) -> Dict[str, Any]:
        raise RuntimeError("nope")

    with pytest.raises(ot.TokenIssueError):
        ot.issue_ephemeral_session(api_key="k", http_post=http_post)
