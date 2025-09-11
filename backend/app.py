from __future__ import annotations

import os
from flask import Flask, jsonify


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
    # during request handling.
    app.config.setdefault("ALLOWED_ORIGINS", os.environ.get("ALLOWED_ORIGINS", ""))
    app.config.setdefault(
        "REALTIME_RATE_WINDOW_SECONDS", int(os.environ.get("REALTIME_RATE_WINDOW_SECONDS", "60"))
    )
    app.config.setdefault(
        "REALTIME_RATE_MAX_REQUESTS", int(os.environ.get("REALTIME_RATE_MAX_REQUESTS", "10"))
    )

    # Register demo blueprint (hello-world route)
    try:
        try:
            # When imported as a package (tests)
            from .demo import demo_bp  # type: ignore
        except Exception:
            try:
                # When executed as a script from backend/ (dev)
                from demo import demo_bp  # type: ignore
            except Exception:
                # Fallback if running with repo root on sys.path
                from backend.demo import demo_bp  # type: ignore
        app.register_blueprint(demo_bp)
    except Exception as exc:  # pragma: no cover - defensive during early scaffold
        # If import fails during partial scaffolding, continue serving health endpoint
        # and surface the error in logs for developer visibility.
        app.logger.debug("Failed to register demo blueprint: %s", exc)

    # Register realtime blueprint (ephemeral token issuance)
    try:
        try:
            # Package import path (tests)
            from .routes.realtime import realtime_bp  # type: ignore
            from .routes import realtime as _realtime_mod  # type: ignore
        except Exception:
            try:
                # Script execution path (dev)
                from routes.realtime import realtime_bp  # type: ignore
                import routes.realtime as _realtime_mod  # type: ignore
            except Exception:
                # Fallback from repo root
                from backend.routes.realtime import realtime_bp  # type: ignore
                import backend.routes.realtime as _realtime_mod  # type: ignore
        # Reset in-memory rate limiter for a fresh app instance (useful in tests)
        try:
            _realtime_mod._REQUEST_LOG.clear()  # type: ignore[attr-defined]
        except Exception:
            pass
        app.register_blueprint(realtime_bp)
    except Exception as exc:  # pragma: no cover - defensive during early scaffold
        app.logger.debug("Failed to register realtime blueprint: %s", exc)

    return app


app = create_app()


if __name__ == "__main__":
    port = int(os.environ.get("BACKEND_PORT", "5001"))
    # Bind to localhost only; development scope per PRD
    app.run(host="127.0.0.1", port=port, debug=True)
