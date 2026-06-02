"""Integration tests: vote create, update, and append-only history."""
from __future__ import annotations

import pytest

from tests.conftest import (
    assert_safe_api_response,
    db_fetch_all,
    db_fetch_one,
    form_post,
)


def _clear_public_figure_vote(app, user_id: str, figure_id: str) -> None:
    from logic.db import DB

    with app.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor()
        try:
            cur.execute(
                """
                DELETE FROM publicFigureVotingHistory
                WHERE userID = %s AND figureID = %s
                """,
                (int(user_id), int(figure_id)),
            )
            cur.execute(
                """
                DELETE FROM publicFigureVotes
                WHERE userID = %s AND figureID = %s
                """,
                (int(user_id), int(figure_id)),
            )
            conn.commit()
        finally:
            conn.close()


def _figure_tallies(app, figure_id: str) -> tuple[int, int, int]:
    rows = db_fetch_all(
        app,
        """
        SELECT answer, COALESCE(isGoldenvote, 0) AS isGolden, COUNT(*) AS c
        FROM publicFigureVotes
        WHERE figureID = %(fid)s
        GROUP BY answer, isGolden
        """,
        {"fid": int(figure_id)},
    )
    likes = dislikes = golden = 0
    for row in rows:
        count = int(row["c"])
        if int(row["isGolden"]) == 1:
            golden += count
        elif int(row["answer"]) == 1:
            likes += count
        else:
            dislikes += count
    return likes, dislikes, golden


def _clear_question_vote(app, user_id: str, question_id: str) -> None:
    from logic.db import DB

    with app.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor()
        try:
            cur.execute(
                """
                DELETE FROM ballotVote
                WHERE userID = %s AND ballotID = %s
                """,
                (int(user_id), int(question_id)),
            )
            conn.commit()
        finally:
            conn.close()


def _history_count(app, user_id: str, figure_id: str) -> int:
    row = db_fetch_one(
        app,
        """
        SELECT COUNT(*) AS c FROM publicFigureVotingHistory
        WHERE userID = %(uid)s AND figureID = %(fid)s
        """,
        {"uid": int(user_id), "fid": int(figure_id)},
    )
    return int(row["c"]) if row else 0


@pytest.mark.integration
def test_public_figure_first_vote_then_update_and_history(
    app,
    client,
    require_db,
    verified_test_user,
    auth_token,
    existing_public_figure,
):
    uid = verified_test_user["userID"]
    fid = existing_public_figure["figureID"]
    _clear_public_figure_vote(app, uid, fid)

    base = {
        "figureID": fid,
        "userID": uid,
        "goldenVote": "0",
    }

    r1 = form_post(
        client, "/user/voteOnPublicFigure", {**base, "vote": "1"}, token=auth_token
    )
    data1 = assert_safe_api_response(r1, allowed_status=(200,))
    assert data1["action"] == "created"
    assert data1["message"] == "vote created"

    row1 = db_fetch_one(
        app,
        """
        SELECT answer FROM publicFigureVotes
        WHERE userID = %(uid)s AND figureID = %(fid)s
        """,
        {"uid": int(uid), "fid": int(fid)},
    )
    assert row1 is not None
    assert int(row1["answer"]) == 1
    hist_after_create = _history_count(app, uid, fid)
    assert hist_after_create >= 1

    r2 = form_post(
        client, "/user/voteOnPublicFigure", {**base, "vote": "0"}, token=auth_token
    )
    data2 = assert_safe_api_response(r2, allowed_status=(200,))
    assert data2["action"] == "updated"
    assert data2["message"] == "vote updated"

    row2 = db_fetch_one(
        app,
        """
        SELECT answer FROM publicFigureVotes
        WHERE userID = %(uid)s AND figureID = %(fid)s
        """,
        {"uid": int(uid), "fid": int(fid)},
    )
    assert row2 is not None
    assert int(row2["answer"]) == 0

    hist_after_update = _history_count(app, uid, fid)
    assert hist_after_update > hist_after_create

    history_rows = db_fetch_all(
        app,
        """
        SELECT answer FROM publicFigureVotingHistory
        WHERE userID = %(uid)s AND figureID = %(fid)s
        ORDER BY historyID ASC
        """,
        {"uid": int(uid), "fid": int(fid)},
    )
    answers = [int(r["answer"]) for r in history_rows]
    assert answers[-1] == 0
    assert 1 in answers


@pytest.mark.integration
def test_public_figure_golden_vote_blocked_when_already_used_elsewhere(
    app,
    client,
    require_db,
    verified_test_user,
    auth_token,
    existing_public_figure,
):
    uid = verified_test_user["userID"]
    figures = db_fetch_all(
        app, "SELECT figureID FROM publicFigure ORDER BY figureID LIMIT 2"
    )
    if len(figures) < 2:
        pytest.skip("Need at least two public figures for golden vote test")

    fid_a = str(figures[0]["figureID"])
    fid_b = str(figures[1]["figureID"])
    _clear_public_figure_vote(app, uid, fid_a)
    _clear_public_figure_vote(app, uid, fid_b)

    r1 = form_post(
        client,
        "/user/voteOnPublicFigure",
        {
            "figureID": fid_a,
            "userID": uid,
            "vote": "1",
            "goldenVote": "1",
        },
        token=auth_token,
    )
    assert_safe_api_response(r1, allowed_status=(200,))

    r2 = form_post(
        client,
        "/user/voteOnPublicFigure",
        {
            "figureID": fid_b,
            "userID": uid,
            "vote": "1",
            "goldenVote": "1",
        },
        token=auth_token,
    )
    data2 = assert_safe_api_response(r2, allowed_status=(400,))
    assert data2.get("error") == "Golden vote already casted"

    r3 = form_post(
        client,
        "/user/voteOnPublicFigure",
        {
            "figureID": fid_a,
            "userID": uid,
            "vote": "0",
            "goldenVote": "0",
        },
        token=auth_token,
    )
    data3 = assert_safe_api_response(r3, allowed_status=(200,))
    assert data3["action"] == "updated"
    assert data3["isGoldenVote"] == 0
    assert data3["goldenVoteUsed"] is False

    row3 = db_fetch_one(
        app,
        """
        SELECT answer, isGoldenvote FROM publicFigureVotes
        WHERE userID = %(uid)s AND figureID = %(fid)s
        """,
        {"uid": int(uid), "fid": int(fid_a)},
    )
    assert row3 is not None
    assert int(row3["answer"]) == 0
    assert int(row3["isGoldenvote"]) == 0

    r4 = form_post(
        client,
        "/user/voteOnPublicFigure",
        {
            "figureID": fid_b,
            "userID": uid,
            "vote": "1",
            "goldenVote": "1",
        },
        token=auth_token,
    )
    data4 = assert_safe_api_response(r4, allowed_status=(200,))
    assert data4["isGoldenVote"] == 1
    assert data4["goldenVoteUsed"] is True


@pytest.mark.integration
def test_golden_vote_to_like_removes_golden_from_counts(
    app,
    client,
    require_db,
    verified_test_user,
    auth_token,
    existing_public_figure,
):
    uid = verified_test_user["userID"]
    fid = existing_public_figure["figureID"]
    _clear_public_figure_vote(app, uid, fid)

    base = {"figureID": fid, "userID": uid}

    likes_before, dislikes_before, golden_before = _figure_tallies(app, fid)
    r1 = form_post(
        client,
        "/user/voteOnPublicFigure",
        {**base, "vote": "1", "goldenVote": "1"},
        token=auth_token,
    )
    data1 = assert_safe_api_response(r1, allowed_status=(200,))
    assert data1["action"] == "created"
    assert data1["isGoldenVote"] == 1
    likes, dislikes, golden = _figure_tallies(app, fid)
    assert golden - golden_before == 1
    assert likes - likes_before == 0
    assert dislikes - dislikes_before == 0

    likes_before, dislikes_before, golden_before = _figure_tallies(app, fid)
    r2 = form_post(
        client,
        "/user/voteOnPublicFigure",
        {**base, "vote": "1", "goldenVote": "0"},
        token=auth_token,
    )
    data2 = assert_safe_api_response(r2, allowed_status=(200,))
    assert data2["action"] == "updated"
    assert data2["isGoldenVote"] == 0
    assert data2["currentVote"] == 1
    assert data2["goldenVoteUsed"] is False

    likes, dislikes, golden = _figure_tallies(app, fid)
    assert golden - golden_before == -1
    assert likes - likes_before == 1
    assert dislikes - dislikes_before == 0


@pytest.mark.integration
def test_golden_vote_reactivates_after_switching_to_like(
    app,
    client,
    require_db,
    verified_test_user,
    auth_token,
    existing_public_figure,
):
    uid = verified_test_user["userID"]
    fid = existing_public_figure["figureID"]
    _clear_public_figure_vote(app, uid, fid)

    base = {"figureID": fid, "userID": uid}

    r1 = form_post(
        client,
        "/user/voteOnPublicFigure",
        {**base, "vote": "1", "goldenVote": "1"},
        token=auth_token,
    )
    data1 = assert_safe_api_response(r1, allowed_status=(200,))
    assert data1["isGoldenVote"] == 1
    assert data1["goldenVoteUsed"] is True

    r2 = form_post(
        client,
        "/user/voteOnPublicFigure",
        {**base, "vote": "1", "goldenVote": "0"},
        token=auth_token,
    )
    data2 = assert_safe_api_response(r2, allowed_status=(200,))
    assert data2["isGoldenVote"] == 0
    assert data2["goldenVoteUsed"] is False

    r3 = form_post(
        client,
        "/user/voteOnPublicFigure",
        {**base, "vote": "1", "goldenVote": "1"},
        token=auth_token,
    )
    data3 = assert_safe_api_response(r3, allowed_status=(200,))
    assert data3["action"] == "updated"
    assert data3["isGoldenVote"] == 1
    assert data3["goldenVoteUsed"] is True

    row = db_fetch_one(
        app,
        """
        SELECT isGoldenvote FROM publicFigureVotes
        WHERE userID = %(uid)s AND figureID = %(fid)s
        """,
        {"uid": int(uid), "fid": int(fid)},
    )
    assert row is not None
    assert int(row["isGoldenvote"]) == 1


@pytest.mark.integration
def test_golden_vote_to_dislike_clears_active_golden(
    app,
    client,
    require_db,
    verified_test_user,
    auth_token,
    existing_public_figure,
):
    uid = verified_test_user["userID"]
    fid = existing_public_figure["figureID"]
    _clear_public_figure_vote(app, uid, fid)

    base = {"figureID": fid, "userID": uid}

    form_post(
        client,
        "/user/voteOnPublicFigure",
        {**base, "vote": "1", "goldenVote": "1"},
        token=auth_token,
    )

    r2 = form_post(
        client,
        "/user/voteOnPublicFigure",
        {**base, "vote": "0", "goldenVote": "0"},
        token=auth_token,
    )
    data2 = assert_safe_api_response(r2, allowed_status=(200,))
    assert data2["isGoldenVote"] == 0
    assert data2["currentVote"] == 0
    assert data2["goldenVoteUsed"] is False


@pytest.mark.integration
def test_like_to_dislike_update_reflects_in_api_state(
    app,
    client,
    require_db,
    verified_test_user,
    auth_token,
    existing_public_figure,
):
    uid = verified_test_user["userID"]
    fid = existing_public_figure["figureID"]
    _clear_public_figure_vote(app, uid, fid)

    base = {"figureID": fid, "userID": uid, "goldenVote": "0"}

    likes_before, dislikes_before, golden_before = _figure_tallies(app, fid)
    r1 = form_post(
        client, "/user/voteOnPublicFigure", {**base, "vote": "1"}, token=auth_token
    )
    data1 = assert_safe_api_response(r1, allowed_status=(200,))
    assert data1["currentVote"] == 1
    assert data1["isGoldenVote"] == 0
    assert data1["hasVoted"] is True
    likes, dislikes, golden = _figure_tallies(app, fid)
    assert likes - likes_before == 1
    assert dislikes - dislikes_before == 0
    assert golden - golden_before == 0

    likes_before, dislikes_before, golden_before = _figure_tallies(app, fid)
    r2 = form_post(
        client, "/user/voteOnPublicFigure", {**base, "vote": "0"}, token=auth_token
    )
    data2 = assert_safe_api_response(r2, allowed_status=(200,))
    assert data2["action"] == "updated"
    assert data2["currentVote"] == 0
    assert data2["isGoldenVote"] == 0

    likes, dislikes, golden = _figure_tallies(app, fid)
    assert likes - likes_before == -1
    assert dislikes - dislikes_before == 1
    assert golden - golden_before == 0


@pytest.mark.integration
def test_question_first_vote_then_update(
    app,
    client,
    require_db,
    verified_test_user,
    auth_token,
    existing_question_poll,
):
    uid = verified_test_user["userID"]
    qid = existing_question_poll["questionPollID"]
    _clear_question_vote(app, uid, qid)

    base = {"questionID": qid, "userID": uid}

    r1 = form_post(
        client, "/user/voteOnQuestion", {**base, "vote": "1"}, token=auth_token
    )
    data1 = assert_safe_api_response(r1, allowed_status=(200,))
    assert data1["action"] == "created"
    assert data1["message"] == "vote created"

    row1 = db_fetch_one(
        app,
        """
        SELECT optionValue FROM ballotVote
        WHERE userID = %(uid)s AND ballotID = %(qid)s
        """,
        {"uid": int(uid), "qid": int(qid)},
    )
    assert row1 is not None
    assert int(row1["optionValue"]) == 1

    r2 = form_post(
        client, "/user/voteOnQuestion", {**base, "vote": "0"}, token=auth_token
    )
    data2 = assert_safe_api_response(r2, allowed_status=(200,))
    assert data2["action"] == "updated"
    assert data2["message"] == "vote updated"

    row2 = db_fetch_one(
        app,
        """
        SELECT optionValue FROM ballotVote
        WHERE userID = %(uid)s AND ballotID = %(qid)s
        """,
        {"uid": int(uid), "qid": int(qid)},
    )
    assert row2 is not None
    assert int(row2["optionValue"]) == 0

    vote_rows = db_fetch_all(
        app,
        """
        SELECT optionValue FROM ballotVote
        WHERE userID = %(uid)s AND ballotID = %(qid)s
        """,
        {"uid": int(uid), "qid": int(qid)},
    )
    assert len(vote_rows) == 1
