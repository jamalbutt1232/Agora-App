"""Compute public-figure vote quotas from vote rows (Schema V2 — no users.dailyVotes)."""

FREE_DAILY_VOTE_LIMIT = 250
PREMIUM_DAILY_VOTE_LIMIT = 30


def daily_vote_limit(premium_user: bool) -> int:
    return PREMIUM_DAILY_VOTE_LIMIT if premium_user else FREE_DAILY_VOTE_LIMIT


def count_daily_figure_votes(cursor, user_id: int) -> int:
    cursor.execute(
        """
        SELECT COUNT(*) AS c FROM publicFigureVotes
        WHERE userID = %(uid)s
          AND DATE(voteTime) = CURDATE()
          AND isGoldenvote = 0
        """,
        {"uid": user_id},
    )
    row = cursor.fetchone()
    if isinstance(row, dict):
        return int(row.get("c") or 0)
    return int(row[0] if row else 0)


def golden_vote_used(cursor, user_id: int) -> bool:
    """True while the user has an active golden vote on any public figure."""
    cursor.execute(
        """
        SELECT 1 FROM publicFigureVotes
        WHERE userID = %(uid)s AND isGoldenvote = 1
        LIMIT 1
        """,
        {"uid": user_id},
    )
    return cursor.fetchone() is not None


def golden_vote_available(cursor, user_id: int) -> bool:
    return not golden_vote_used(cursor, user_id)


def fetch_public_figure_vote_state(cursor, user_id: int, figure_id: int) -> dict:
    """Current vote row for one user + figure (after addVote)."""
    cursor.execute(
        """
        SELECT answer, COALESCE(isGoldenvote, 0) AS isGoldenvote
        FROM publicFigureVotes
        WHERE userID = %(uid)s AND figureID = %(fid)s
        LIMIT 1
        """,
        {"uid": user_id, "fid": figure_id},
    )
    row = cursor.fetchone()
    if not row:
        return {
            "hasVoted": False,
            "currentVote": None,
            "isGoldenVote": 0,
        }
    answer = row.get("answer")
    if isinstance(answer, bytes):
        answer = 1 if answer in (b"\x01", b"\x01\x00") else 0
    elif answer is True:
        answer = 1
    elif answer is False:
        answer = 0
    else:
        answer = int(answer) if answer is not None else None
    is_golden = row.get("isGoldenvote")
    if isinstance(is_golden, bytes):
        is_golden = 1 if is_golden in (b"\x01", b"\x01\x00") else 0
    else:
        is_golden = int(is_golden or 0)
    return {
        "hasVoted": answer is not None,
        "currentVote": answer,
        "isGoldenVote": 1 if is_golden == 1 else 0,
    }


def remaining_daily_votes(cursor, user_id: int, premium_user: bool) -> int:
    limit = daily_vote_limit(premium_user)
    used = count_daily_figure_votes(cursor, user_id)
    return max(0, limit - used)
