from __future__ import annotations

from flask import Flask, Blueprint, jsonify

# Define API blueprint mounted at /api
api_bp = Blueprint("api", __name__, url_prefix="/api")


@api_bp.get("/hello")
def hello() -> tuple[dict, int]:
    return {"message": "Hello from Flask"}, 200


def create_app() -> Flask:
    app = Flask(__name__)
    app.register_blueprint(api_bp)
    return app


# WSGI application entrypoint for `flask --app backend.app run`
app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
