"""Unit tests for survey aggregate helpers."""
from logic.survey_aggregates import _binary_row, _mask_bucket, _scale_row


def test_scale_row_empty():
    row = _scale_row({"response_count": 0, "avg_rating": None})
    assert row["response_count"] == 0
    assert row["avg_rating"] is None


def test_binary_pct_excludes_unknown():
    row = _binary_row({"count_yes": 30, "count_no": 70, "count_unknown": 10})
    assert row["pct_yes"] == 30.0
    assert row["pct_no"] == 70.0
    assert row["count_unknown"] == 10


def test_mask_bucket_below_minimum():
    masked = _mask_bucket({"response_count": 2, "avg_rating": 4.0}, min_size=5)
    assert masked["hidden"] is True
    assert masked["response_count"] == 2


def test_mask_bucket_meets_minimum():
    masked = _mask_bucket({"response_count": 10, "avg_rating": 3.5}, min_size=5)
    assert masked["hidden"] is False
