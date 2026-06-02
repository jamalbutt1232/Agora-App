from logic.user_questions import _format_question_rows, _pick_field


def test_pick_field_creationdate_alias():
    row = {"creationDate": "2026-01-01 12:00:00"}
    assert _pick_field(row, "creationdate", "creationDate") == "2026-01-01 12:00:00"


def test_pick_field_lowercase_alias():
    row = {"creationdate": "2026-06-14 01:38:00"}
    assert _pick_field(row, "creationdate", "creationDate") == "2026-06-14 01:38:00"


def test_format_question_rows_missing_creationdate():
    rows = [{"questionPollID": 1, "creationDate": "2026-01-01", "endDate": "2026-12-31"}]
    out = _format_question_rows(rows)
    assert out[0]["creationdate"] == "2026-01-01"
    assert out[0]["endDate"] == "2026-12-31"


def test_format_question_rows_empty_when_missing():
    rows = [{"questionPollID": 1}]
    out = _format_question_rows(rows)
    assert out[0]["creationdate"] == ""
    assert out[0]["endDate"] == ""
