from __future__ import annotations

from flask import Flask, Blueprint, jsonify
import logging
import os
from pathlib import Path
from dotenv import load_dotenv


# Load environment variables from backend/.env if present
_BASE_DIR = Path(__file__).resolve().parent
load_dotenv(_BASE_DIR / ".env")

# Define API blueprint mounted at /api
api_bp = Blueprint("api", __name__, url_prefix="/api")


@api_bp.get("/hello")
def hello() -> tuple[dict, int]:
    return {"message": "Hello from Flask"}, 200


def create_app() -> Flask:
    app = Flask(__name__)

    # Basic config for realtime tokens; values can be provided via env vars
    app.config.setdefault("OPENAI_API_KEY", os.environ.get("OPENAI_API_KEY"))
    app.config.setdefault("REALTIME_MODEL", os.environ.get("REALTIME_MODEL", "gpt-4o-realtime-preview"))
    app.config.setdefault("REALTIME_VOICE", os.environ.get("REALTIME_VOICE", "verse"))
    app.config.setdefault("REALTIME_TOKEN_TTL", int(os.environ.get("REALTIME_TOKEN_TTL", "50")))

    # Register core API blueprint
    app.register_blueprint(api_bp)

    # Register realtime API blueprint
    try:
        from .routes.realtime import realtime_bp  # type: ignore

        app.register_blueprint(realtime_bp)
    except Exception as e:
        # Log but do not crash app if realtime is misconfigured during early dev
        app.logger.warning("realtime.blueprint.load_failed: %s", e)

    return app


# WSGI application entrypoint for `flask --app backend.app run`
app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
