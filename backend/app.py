import os
from flask import Flask, jsonify


def create_app() -> Flask:
    app = Flask(__name__)

    @app.get("/api/hello")
    def hello():
        return jsonify({"message": "Hello, World!"})

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("APP_BACKEND_PORT", 5001))
    app.run(host="0.0.0.0", port=port, debug=True)

