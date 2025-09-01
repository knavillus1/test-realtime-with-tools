from __future__ import annotations

import os
import socket
from flask import Flask, jsonify
from flask_cors import CORS


def create_app() -> Flask:
    app = Flask(__name__)
    # Allow Vite dev server origin during development
    CORS(app, resources={r"/api/*": {"origins": ["http://localhost:5173"]}})

    @app.get("/api/hello")
    def hello():
        return jsonify({"message": "Hello from backend"})

    return app


def find_available_port(start: int) -> int:
    port = start
    while True:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                s.bind(("127.0.0.1", port))
                # If bind succeeds, the port appears available
                return port
            except OSError:
                port += 1


if __name__ == "__main__":
    app = create_app()
    default_port = int(os.environ.get("PORT", "8000"))
    port = find_available_port(default_port)
    host = "0.0.0.0"
    print("[backend] Flask starting...")
    print(f"[backend] URL: http://localhost:{port}")
    print(f"[backend] Host: {host}")
    if port != default_port:
        print(f"[backend] Note: default port {default_port} in use, selected available port {port}")
    app.run(host=host, port=port)
