from __future__ import annotations

__all__ = [
    "DEFAULT_MODEL",
    "DEFAULT_VOICE",
]

# Defaults can be overridden via Flask config or env vars
DEFAULT_MODEL = "gpt-4o-realtime-preview"
DEFAULT_VOICE = "verse"

