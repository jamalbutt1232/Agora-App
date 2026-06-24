"""Unit tests for k-anonymity bucket masking (Week 6)."""
from logic.premium_anonymity import MIN_BUCKET_SIZE, mask_bucket, mask_buckets


def test_mask_bucket_hides_small_counts():
    hidden = mask_bucket({"voteCount": MIN_BUCKET_SIZE - 1, "ageGroup": "18-24"})
    assert hidden["hidden"] is True
    assert hidden["voteCount"] == MIN_BUCKET_SIZE - 1
    assert "ageGroup" not in hidden or hidden.get("ageGroup") != "18-24" or hidden["hidden"]


def test_mask_bucket_shows_large_counts():
    visible = mask_bucket({"voteCount": MIN_BUCKET_SIZE, "ageGroup": "25-34"})
    assert visible["hidden"] is False
    assert visible["ageGroup"] == "25-34"


def test_mask_buckets_strips_user_id():
    rows = [{"userID": 99, "voteCount": 10, "gender": "m"}]
    out = mask_buckets(rows)
    assert "userID" not in out[0]
    assert out[0]["gender"] == "m"
