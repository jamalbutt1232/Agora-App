from logic.user_figures_browse import _annotate_like_flags


def test_annotate_like_flags_sets_has_voted_and_current_vote():
    rows = [{"figureID": 1, "answer": b"\x01", "isGoldenvote": 0}]
    out = _annotate_like_flags(rows)
    assert out[0]["hasVoted"] is True
    assert out[0]["currentVote"] == 1
    assert out[0]["isLiked"] is True
    assert out[0]["isDisliked"] is False
    assert out[0]["isGoldenVote"] == 0


def test_annotate_like_flags_golden_not_counted_as_like():
    rows = [{"figureID": 1, "answer": b"\x01", "isGoldenvote": 1}]
    out = _annotate_like_flags(rows, golden_vote_used_flag=True)
    assert out[0]["hasVoted"] is True
    assert out[0]["currentVote"] == 1
    assert out[0]["isLiked"] is False
    assert out[0]["isDisliked"] is False
    assert out[0]["isGoldenVote"] == 1
    assert out[0]["goldenVoteUsed"] is True


def test_annotate_like_flags_golden_cleared_flag_false():
    rows = [{"figureID": 1, "answer": b"\x01", "isGoldenvote": 0}]
    out = _annotate_like_flags(rows, golden_vote_used_flag=False)
    assert out[0]["goldenVoteUsed"] is False


def test_annotate_like_flags_no_vote():
    rows = [{"figureID": 2, "answer": None, "isGoldenvote": None}]
    out = _annotate_like_flags(rows)
    assert out[0]["hasVoted"] is False
    assert out[0]["currentVote"] is None
    assert out[0]["isLiked"] is False
    assert out[0]["isDisliked"] is False
