from __future__ import annotations

import time as _time
from dataclasses import dataclass, field
from typing import Callable, Dict, List


@dataclass
class SlidingWindowLimiter:
    window_seconds: int
    max_requests: int
    time_fn: Callable[[], float] = _time.time
    _requests: Dict[str, List[float]] = field(default_factory=dict)

    def allow(self, key: str) -> bool:
        now = self.time_fn()
        window_start = now - self.window_seconds
        arr = self._requests.setdefault(key, [])
        # drop old entries
        while arr and arr[0] < window_start:
            arr.pop(0)
        if len(arr) >= self.max_requests:
            return False
        arr.append(now)
        return True

    def reset(self) -> None:
        self._requests.clear()

    def set_params(self, *, window_seconds: int | None = None, max_requests: int | None = None) -> None:
        if window_seconds is not None:
            self.window_seconds = int(window_seconds)
        if max_requests is not None:
            self.max_requests = int(max_requests)

