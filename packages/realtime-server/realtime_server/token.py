from __future__ import annotations

import logging
import os
from typing import Any, Dict, Optional

import requests

from . import DEFAULT_MODEL, DEFAULT_VOICE


class TokenMintError(RuntimeError):
    pass


def _clamp_ttl(ttl_seconds: int) -> int:
    """Clamp TTL to a safe range (5..60s), default to 50 if out-of-range."""
    if ttl_seconds < 5 or ttl_seconds > 60:
        return 50
    return ttl_seconds


def mint_ephemeral_realtime_token(
    *,
    api_key: str,
    model: str | None = None,
    voice: str | None = None,
    instructions: str | None = None,
    ttl_seconds: int = 50,
    logger: Optional[logging.Logger] = None,
) -> Dict[str, Any]:
    """
    Call OpenAI Realtime sessions API to mint a short-lived client token.

    Returns a dict containing at least:
      { "client_secret": { "value": str, "expires_at": str }, "id": str, ... }

    Raises TokenMintError on failure.
    """
    log = logger or logging.getLogger(__name__)
    if not api_key:
        raise TokenMintError("Missing OPENAI_API_KEY for token mint")

    url = "https://api.openai.com/v1/realtime/sessions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    payload: Dict[str, Any] = {
        "model": model or DEFAULT_MODEL,
        # Some models accept a default voice for generated audio
        "voice": (voice or DEFAULT_VOICE),
        # Note: Some API versions reject 'expires_in'; omit to use service default TTL
    }
    # Provide system-level instructions when supplied (style/persona guidance)
    if instructions:
        payload["instructions"] = instructions

    try:
        resp = requests.post(url, headers=headers, json=payload, timeout=10)
    except Exception as e:  # pragma: no cover - network errors
        log.error("realtime.token.mint.request_error: %s", e)
        raise TokenMintError("Failed to reach OpenAI for token mint") from e

    if resp.status_code >= 400:
        log.warning(
            "realtime.token.mint.http_error status=%s body=%s", resp.status_code, _safe_body(resp)
        )
        raise TokenMintError(f"OpenAI token mint failed: HTTP {resp.status_code}")

    try:
        data = resp.json()
    except ValueError as e:
        log.error("realtime.token.mint.bad_json: %s", e)
        raise TokenMintError("Invalid JSON from token mint") from e

    # Minimal sanity check for expected keys
    if not isinstance(data, dict) or "client_secret" not in data:
        log.error("realtime.token.mint.missing_fields: %s", data)
        raise TokenMintError("Token mint response missing client_secret")

    log.info("realtime.token.mint.success")
    return data


def _safe_body(resp: requests.Response) -> str:
    try:
        txt = resp.text
        # Truncate to keep logs minimal and avoid PII
        return txt[:512]
    except Exception:
        return "<unavailable>"
