from __future__ import annotations

import os
import sys
from flask import Flask, jsonify

# Allow running as either `python -m backend.app` or `python backend/app.py`
# Without multi-path import fallbacks. When executed directly as a script,
# ensure the repository root is on sys.path so `import backend.*` resolves.
if __name__ == "__main__" and __package__ is None:  # pragma: no cover - execution mode shim
    sys.path.append(os.path.dirname(os.path.dirname(__file__)))


def create_app() -> Flask:
    app = Flask(__name__)

    # Load environment variables from .env if available
    try:  # pragma: no cover - optional dependency
        from dotenv import load_dotenv  # type: ignore

        load_dotenv()
    except Exception:
        # Keep going if python-dotenv is not installed yet
        pass

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    # Capture runtime configuration from environment at app creation time so
    # tests can vary behavior per app instance without depending on process-env
    # during request handling. Store a dataclass and mirror key values for
    # compatibility with existing modules until fully migrated.
    from backend.config import Config  # type: ignore
    cfg = Config.from_env()
    app.config["APP_CONFIG"] = cfg
    app.config["ALLOWED_ORIGINS"] = ",".join(cfg.ALLOWED_ORIGINS)
    app.config["REALTIME_RATE_WINDOW_SECONDS"] = cfg.REALTIME_RATE_WINDOW_SECONDS
    app.config["REALTIME_RATE_MAX_REQUESTS"] = cfg.REALTIME_RATE_MAX_REQUESTS

    # Register demo blueprint (hello-world route)
    from backend.demo import demo_bp  # type: ignore
    app.register_blueprint(demo_bp)

    # Register realtime blueprint (ephemeral token issuance)
    import backend.routes.realtime as _realtime_mod  # type: ignore
    # Reset in-memory rate limiter for a fresh app instance (useful in tests)
    try:
        _realtime_mod.reset_rate_limiter(
            window_seconds=cfg.REALTIME_RATE_WINDOW_SECONDS,
            max_requests=cfg.REALTIME_RATE_MAX_REQUESTS,
        )
    except Exception:
        pass
    app.register_blueprint(_realtime_mod.realtime_bp)

    return app


app = create_app()


if __name__ == "__main__":
    port = int(os.environ.get("BACKEND_PORT", "5001"))
    # Bind to localhost only; development scope per PRD
    app.run(host="127.0.0.1", port=port, debug=True)
