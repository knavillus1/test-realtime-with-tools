from __future__ import annotations

import os
from dataclasses import dataclass
from typing import List


def _parse_allowed(origins: str | None) -> List[str]:
    raw = (origins or "").strip()
    if not raw:
        return []
    return [o.strip() for o in raw.split(",") if o.strip()]


@dataclass
class Config:
    ALLOWED_ORIGINS: List[str]
    REALTIME_RATE_WINDOW_SECONDS: int
    REALTIME_RATE_MAX_REQUESTS: int
    OPENAI_REALTIME_MODEL: str
    OPENAI_API_BASE: str

    @classmethod
    def from_env(cls) -> "Config":
        return cls(
            ALLOWED_ORIGINS=_parse_allowed(os.environ.get("ALLOWED_ORIGINS")),
            REALTIME_RATE_WINDOW_SECONDS=int(os.environ.get("REALTIME_RATE_WINDOW_SECONDS", "60")),
            REALTIME_RATE_MAX_REQUESTS=int(os.environ.get("REALTIME_RATE_MAX_REQUESTS", "10")),
            OPENAI_REALTIME_MODEL=os.environ.get("OPENAI_REALTIME_MODEL", "gpt-realtime"),
            OPENAI_API_BASE=os.environ.get("OPENAI_API_BASE", "https://api.openai.com"),
        )

