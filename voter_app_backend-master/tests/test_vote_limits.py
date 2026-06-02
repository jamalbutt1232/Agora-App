from logic.vote_limits import (
    FREE_DAILY_VOTE_LIMIT,
    PREMIUM_DAILY_VOTE_LIMIT,
    daily_vote_limit,
)


def test_daily_vote_limit_free():
    assert daily_vote_limit(False) == FREE_DAILY_VOTE_LIMIT


def test_daily_vote_limit_premium():
    assert daily_vote_limit(True) == PREMIUM_DAILY_VOTE_LIMIT
