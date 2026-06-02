from logic.user_questions import _annotate_question_vote


def test_annotate_question_vote_sets_has_voted():
    row = _annotate_question_vote({"answer": 0})
    assert row["hasVoted"] is True
    assert row["userAnswer"] == 0


def test_annotate_question_vote_no_vote():
    row = _annotate_question_vote({"answer": None})
    assert row["hasVoted"] is False
    assert row["userAnswer"] is None
