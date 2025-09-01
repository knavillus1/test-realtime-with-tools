import os
from flask import Flask, jsonify


def create_app() -> Flask:
    app = Flask(__name__)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"}), 200

    @app.get("/api/hello")
    def hello():
        return jsonify({"message": "Hello from Flask"}), 200

    return app


app = create_app()


if __name__ == "__main__":
    host = os.getenv("HOST", "127.0.0.1")
    try:
        port = int(os.getenv("PORT", "5000"))
    except ValueError:
        port = 5000

    print(f"[backend] Starting Flask on http://{host}:{port}")
    app.run(host=host, port=port)

