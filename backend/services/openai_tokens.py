from __future__ import annotations

import json
import os
import time
import urllib.request
from typing import Any, Dict, Tuple, Callable


DEFAULT_REALTIME_MODEL = os.environ.get(
    "OPENAI_REALTIME_MODEL",
    # Default to canonical realtime model; avoid dated previews
    "gpt-realtime",
)

DEFAULT_API_BASE = os.environ.get("OPENAI_API_BASE", "https://api.openai.com")


class TokenIssueError(RuntimeError):
    """Raised when issuing an ephemeral token fails."""
    pass


def _default_http(url: str, data: bytes, headers: Dict[str, str]) -> bytes:
    req = urllib.request.Request(url, data=data, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=10) as resp:  # nosec - controlled URL
        return resp.read()


def _http_post_json(
    url: str,
    payload: Dict[str, Any],
    headers: Dict[str, str],
    *,
    http_func: Callable[[str, bytes, Dict[str, str]], bytes] | None = None,
    sleep_func: Callable[[float], None] | None = None,
    max_retries: int = 3,
) -> Dict[str, Any]:
    """
    Post JSON to the given URL with simple retry/backoff on transient failures.
    Allows injecting a custom HTTP function and sleep for tests.
    """
    http = http_func or _default_http
    sleeper = sleep_func or time.sleep
    data = json.dumps(payload).encode("utf-8")
    last_exc: Exception | None = None
    for attempt in range(1, max_retries + 1):
        try:
            body = http(url, data, headers).decode("utf-8")
            return json.loads(body) if body else {}
        except Exception as exc:  # pragma: no cover - exercised via tests with injected http
            last_exc = exc
            if attempt >= max_retries:
                break
            # Small jittered backoff
            delay = 0.05 * attempt
            try:
                sleeper(delay)
            except Exception:
                pass
    assert last_exc is not None
    raise last_exc


def issue_ephemeral_session(
    *,
    api_key: str | None = None,
    model: str | None = None,
    api_base: str | None = None,
    http_post: Callable[[str, Dict[str, Any], Dict[str, str]], Dict[str, Any]] | None = None,
) -> Tuple[str, int]:
    """
    Create a short-lived ephemeral session token for OpenAI Realtime (WebRTC).

    Returns (token, expires_at_epoch_seconds).

    Never exposes the long-lived API key.
    """
    key = api_key or os.environ.get("OPENAI_API_KEY")
    if not key:
        raise TokenIssueError("OPENAI_API_KEY is not configured")

    base = (api_base or DEFAULT_API_BASE).rstrip("/")
    model_name = model or DEFAULT_REALTIME_MODEL

    url = f"{base}/v1/realtime/sessions"
    headers = {
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    }
    payload: Dict[str, Any] = {
        "model": model_name,
    }

    try:
        if http_post is not None:
            res = http_post(url, payload, headers)
        else:
            res = _http_post_json(url, payload, headers)
    except Exception as exc:  # pragma: no cover - network/runtime specific
        raise TokenIssueError(f"Failed to create ephemeral session: {exc}") from exc

    # API returns shape similar to:
    # {
    #   "id": "sess_...",
    #   "client_secret": { "value": "ephemeral_key", "expires_at": 1710000000 },
    #   ...
    # }
    secret = res.get("client_secret") or {}
    token = secret.get("value") or res.get("ephemeral_key")
    expires_at = secret.get("expires_at") or res.get("expires_at")

    if not token or not expires_at:
        # Fallback: allow callers to inspect raw for debugging
        raise TokenIssueError("Ephemeral token response missing token or expiry")

    # Ensure int epoch seconds
    if isinstance(expires_at, (float, str)):
        try:
            expires_at = int(float(expires_at))
        except ValueError as exc:  # pragma: no cover - defensive
            raise TokenIssueError("Invalid expires_at in response") from exc

    # Sanity check: must be in the future
    if expires_at <= int(time.time()):  # pragma: no cover - defensive
        raise TokenIssueError("Received already-expired token")

    return str(token), int(expires_at)
