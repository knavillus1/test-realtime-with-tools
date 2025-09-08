from __future__ import annotations

import os
from flask import Flask, jsonify


def create_app() -> Flask:
    app = Flask(__name__)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    # Register demo blueprint (hello-world route)
    try:
        from demo import demo_bp  # type: ignore

        app.register_blueprint(demo_bp)
    except Exception as exc:  # pragma: no cover - defensive during early scaffold
        # If import fails during partial scaffolding, continue serving health endpoint
        # and surface the error in logs for developer visibility.
        app.logger.debug("Failed to register demo blueprint: %s", exc)

    return app


app = create_app()


if __name__ == "__main__":
    port = int(os.environ.get("BACKEND_PORT", "5001"))
    # Bind to localhost only; development scope per PRD
    app.run(host="127.0.0.1", port=port, debug=True)
