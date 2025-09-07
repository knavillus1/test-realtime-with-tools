from __future__ import annotations

import json
import logging
import os
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict

from flask import Blueprint, current_app, jsonify, request

# Ensure local package path for `realtime_server` is importable in dev
_ROOT = Path(__file__).resolve().parents[2]  # repo root
_PKG_DIR = _ROOT / "packages" / "realtime-server"
if str(_PKG_DIR) not in sys.path:
    sys.path.append(str(_PKG_DIR))

try:
    from realtime_server.token import mint_ephemeral_realtime_token, TokenMintError  # type: ignore
except Exception as e:  # pragma: no cover
    raise RuntimeError(f"Failed to import realtime_server package: {e}")


realtime_bp = Blueprint("realtime", __name__, url_prefix="/api/realtime")


def _get_config() -> Dict[str, Any]:
    cfg = {
        "OPENAI_API_KEY": os.environ.get("OPENAI_API_KEY")
        or current_app.config.get("OPENAI_API_KEY"),
        "REALTIME_MODEL": os.environ.get("REALTIME_MODEL")
        or current_app.config.get("REALTIME_MODEL")
        or "gpt-realtime",
        "REALTIME_VOICE": os.environ.get("REALTIME_VOICE")
        or current_app.config.get("REALTIME_VOICE")
        or "verse",
        "REALTIME_TOKEN_TTL": int(
            os.environ.get("REALTIME_TOKEN_TTL")
            or current_app.config.get("REALTIME_TOKEN_TTL")
            or 50
        ),
    }
    return cfg


def _coerce_ttl(ttl_raw: Any, default_ttl: int) -> int:
    """Parse and clamp TTL to a safe range. Service requires <60s; clamp to 59.

    Also enforce a small sane lower bound to avoid zero/negative values.
    """
    try:
        ttl_int = int(ttl_raw)
    except Exception:
        ttl_int = int(default_ttl)

    if ttl_int > 59:
        ttl_int = 59
    if ttl_int < 5:
        ttl_int = 5
    return ttl_int


def _mint_response(*, api_key: str, model: str, voice: str, instructions: str | None, ttl: int):
    logger = current_app.logger  # type: ignore[assignment]
    try:
        result = mint_ephemeral_realtime_token(
            api_key=api_key,
            model=model,
            voice=voice,
            instructions=instructions,
            ttl_seconds=ttl,
            logger=logger,
        )
    except TokenMintError:
        return jsonify({"error": "Unable to mint token"}), 502

    # Normalize response for the client SDK: expect { token, model, expires_at?, id? }
    client_secret = (result or {}).get("client_secret") or {}
    token_value = client_secret.get("value")
    if not token_value:
        logger.warning("realtime.token.mint.missing_client_secret")
        return jsonify({"error": "Unable to mint token"}), 502

    resp_body = {
        "token": token_value,
        "model": model,
    }
    if "expires_at" in client_secret:
        resp_body["expires_at"] = client_secret["expires_at"]
    if "id" in result:
        resp_body["id"] = result["id"]

    return jsonify(resp_body), 200


@realtime_bp.post("/token")
def mint_token():
    cfg = _get_config()
    logger = current_app.logger  # type: ignore[assignment]
    # Allow body to override model/voice/ttl within safe bounds
    try:
        body = request.get_json(silent=True) or {}
    except Exception:
        body = {}

    model = (body.get("model") or cfg["REALTIME_MODEL"]).strip()
    # Normalize voice to lowercase to match OpenAI API expectations
    voice = (body.get("voice") or cfg["REALTIME_VOICE"]).strip().lower()
    # Optional style instructions passed through to session as system instructions
    instructions = None
    try:
        _style = (body.get("style") or "").strip()
        instructions = _style if _style else None
    except Exception:
        instructions = None
    ttl_int = _coerce_ttl(body.get("ttl"), cfg["REALTIME_TOKEN_TTL"])

    api_key = cfg["OPENAI_API_KEY"]
    if not api_key:
        logger.warning("realtime.token.mint.missing_key")
        # Do not reveal secret expectations to client
        return jsonify({"error": "Server configuration incomplete"}), 503
    return _mint_response(
        api_key=api_key, model=model, voice=voice, instructions=instructions, ttl=ttl_int
    )


@realtime_bp.get("/token")
def mint_token_get():
    """Primary endpoint for minting tokens via GET.

    Accepts optional query params: model, voice, style, ttl
    """
    cfg = _get_config()
    logger = current_app.logger  # type: ignore[assignment]

    args = request.args or {}
    model = (args.get("model") or cfg["REALTIME_MODEL"]).strip()
    voice = (args.get("voice") or cfg["REALTIME_VOICE"]).strip().lower()
    instructions = None
    try:
        _style = (args.get("style") or "").strip()
        instructions = _style if _style else None
    except Exception:
        instructions = None
    ttl_int = _coerce_ttl(args.get("ttl"), cfg["REALTIME_TOKEN_TTL"])

    api_key = cfg["OPENAI_API_KEY"]
    if not api_key:
        logger.warning("realtime.token.mint.missing_key")
        return jsonify({"error": "Server configuration incomplete"}), 503

    return _mint_response(
        api_key=api_key, model=model, voice=voice, instructions=instructions, ttl=ttl_int
    )
