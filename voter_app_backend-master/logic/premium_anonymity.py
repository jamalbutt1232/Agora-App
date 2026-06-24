"""k-anonymity helpers for Premium politician analytics (Week 6).

Rules:
- Never return userID or vote-level rows from analytics endpoints.
- Suppress demographic buckets with fewer than MIN_BUCKET_SIZE voters.
- Excludes users with optOutStats=1 and deleted accounts at query time.
"""
from __future__ import annotations

import os
from typing import Any

# Minimum voters in a bucket before it is shown (GDPR / re-identification guard).
MIN_BUCKET_SIZE = max(1, int(os.environ.get("PREMIUM_MIN_BUCKET_SIZE", "5")))

# SQL fragment appended to voter joins in analytics queries.
VOTER_ELIGIBILITY_SQL = """
    AND (u.accountDeletedAt IS NULL)
    AND (u.optOutStats IS NULL OR u.optOutStats = 0)
"""


def mask_bucket(bucket: dict[str, Any] | None, min_size: int = MIN_BUCKET_SIZE) -> dict[str, Any]:
    """Hide bucket counts below threshold; never expose individual voters."""
    if bucket is None:
        return {"hidden": True, "voteCount": 0}
    count = int(bucket.get("voteCount") or bucket.get("response_count") or 0)
    if count < min_size:
        return {"hidden": True, "voteCount": count}
    out = dict(bucket)
    out["hidden"] = False
    out["voteCount"] = count
    out.pop("userID", None)
    return out


def mask_buckets(rows: list[dict[str, Any]], count_key: str = "voteCount") -> list[dict[str, Any]]:
    masked: list[dict[str, Any]] = []
    for row in rows:
        item = dict(row)
        item.pop("userID", None)
        item.pop("email", None)
        count = int(item.get(count_key) or item.get("response_count") or 0)
        if count < MIN_BUCKET_SIZE:
            masked.append({"hidden": True, "voteCount": count})
        else:
            item["hidden"] = False
            item["voteCount"] = count
            masked.append(item)
    return masked
