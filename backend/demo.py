from __future__ import annotations

from flask import Blueprint, jsonify


demo_bp = Blueprint("demo", __name__, url_prefix="/api")


@demo_bp.get("/hello")
def hello():
    return jsonify({"message": "Hello, world!"})

