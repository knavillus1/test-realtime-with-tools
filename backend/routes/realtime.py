from __future__ import annotations

import os
import time
import typing as t
from urllib.parse import urlparse

from flask import Blueprint, jsonify, request, current_app, Response
from backend.services import openai_tokens as ot  # type: ignore
from backend.utils.rate_limit import SlidingWindowLimiter  # type: ignore


realtime_bp = Blueprint("realtime", __name__, url_prefix="/api/realtime")


# Sliding window limiter instance (parameters set by app on startup)
_limiter = SlidingWindowLimiter(window_seconds=60, max_requests=10)


def reset_rate_limiter(window_seconds: int | None = None, max_requests: int | None = None) -> None:
    """Reset limiter state and optionally update parameters (used by app/tests)."""
    _limiter.reset()
    if window_seconds is not None or max_requests is not None:
        _limiter.set_params(window_seconds=window_seconds, max_requests=max_requests)


def _origin_from_request() -> str | None:
    origin = request.headers.get("Origin")
    if origin:
        return origin
    # Fallback to referer host
    ref = request.headers.get("Referer")
    if ref:
        try:
            p = urlparse(ref)
            if p.scheme and p.netloc:
                return f"{p.scheme}://{p.netloc}"
        except Exception:  # pragma: no cover - defensive
            pass
    return None


def _is_origin_allowed(origin: str | None) -> bool:
    # Prefer app-configured allowlist captured at app creation time
    cfg_obj = current_app.config.get("APP_CONFIG")
    if cfg_obj is not None:
        try:
            allowed = set(getattr(cfg_obj, "ALLOWED_ORIGINS", []) or [])
        except Exception:  # pragma: no cover - defensive
            allowed = set()
    else:
        cfg = (current_app.config.get("ALLOWED_ORIGINS") or "").strip()  # type: ignore[arg-type]
        allowed = {o.strip() for o in cfg.split(",") if o.strip()}
    # Sensible defaults for local dev if unset
    if not allowed:
        allowed = {
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        }
    if "*" in allowed:
        return True
    return bool(origin and origin in allowed)


def _rate_limited(ip: str) -> bool:
    cfg_obj = current_app.config.get("APP_CONFIG")
    if cfg_obj is not None:
        _limiter.set_params(
            window_seconds=int(getattr(cfg_obj, "REALTIME_RATE_WINDOW_SECONDS", 60)),
            max_requests=int(getattr(cfg_obj, "REALTIME_RATE_MAX_REQUESTS", 10)),
        )
    else:
        _limiter.set_params(
            window_seconds=int(current_app.config.get("REALTIME_RATE_WINDOW_SECONDS", 60)),
            max_requests=int(current_app.config.get("REALTIME_RATE_MAX_REQUESTS", 10)),
        )
    return not _limiter.allow(ip)


@realtime_bp.get("/token")
def get_realtime_token() -> Response:
    # Origin check
    origin = _origin_from_request()
    if not _is_origin_allowed(origin):
        return jsonify({"error": "Forbidden origin"}), 403

    # Rate limit per-IP
    ip = request.headers.get("X-Forwarded-For", request.remote_addr or "?")
    ip = (ip or "?").split(",")[0].strip()
    if _rate_limited(ip):
        return jsonify({"error": "Rate limit exceeded"}), 429

    try:
        token, expires_at = ot.issue_ephemeral_session()
    except ot.TokenIssueError as e:
        current_app.logger.warning("Token issue failed: %s", e)
        return jsonify({"error": str(e)}), 500

    resp = jsonify(
        {
            "token": token,
            "expires_at": expires_at,
            "model": ot.DEFAULT_REALTIME_MODEL,
            "api_base": ot.DEFAULT_API_BASE,
        }
    )
    # Allow the calling origin for this response only
    if origin:
        resp.headers["Access-Control-Allow-Origin"] = origin
        resp.headers["Vary"] = "Origin"
    return resp
