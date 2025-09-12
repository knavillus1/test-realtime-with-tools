from __future__ import annotations

from backend.utils.rate_limit import SlidingWindowLimiter  # type: ignore


def test_sliding_window_allows_and_denies_then_allows_after_window():
    current = 0.0

    def now() -> float:
        return current

    lim = SlidingWindowLimiter(window_seconds=10, max_requests=2, time_fn=now)

    assert lim.allow("ip1") is True
    assert lim.allow("ip1") is True
    # Third within window denied
    assert lim.allow("ip1") is False

    # Advance beyond window, should allow again
    current = 11.0
    assert lim.allow("ip1") is True


def test_reset_clears_state():
    current = 0.0

    def now() -> float:
        return current

    lim = SlidingWindowLimiter(window_seconds=10, max_requests=1, time_fn=now)
    assert lim.allow("ip2") is True
    assert lim.allow("ip2") is False
    lim.reset()
    assert lim.allow("ip2") is True

