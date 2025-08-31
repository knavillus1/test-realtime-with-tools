from __future__ import annotations

from flask import Flask, jsonify


def create_app() -> Flask:
    app = Flask(__name__)

    @app.get("/api/health")
    def health():  # type: ignore[unused-ignore]
        return jsonify({"status": "ok"}), 200

    return app


app = create_app()

if __name__ == "__main__":
    # Development entrypoint for local runs
    app.run(host="127.0.0.1", port=5000, debug=True)

