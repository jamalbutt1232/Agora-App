"""Politician Premium subscription state and access guards (Week 6)."""
from __future__ import annotations

from datetime import datetime
from typing import Any

from logic.politician_service import (
    APPROVED_POLITICIAN_STATUS,
    load_approved_politician_for_submission,
)

PREMIUM_REQUIRED_ERROR = "Premium subscription required for this feature."
PREMIUM_NOT_VERIFIED_ERROR = "Verified politician profile required."


def normalize_premium_status(value: Any) -> str:
    status = str(value or "none").strip().lower()
    if status in ("active", "past_due", "canceled", "trialing"):
        return status
    return "none"


def is_premium_active(row: dict[str, Any]) -> bool:
    """True when politician has an active Premium subscription."""
    status = normalize_premium_status(row.get("premiumStatus"))
    if status not in ("active", "trialing"):
        return False
    expires = row.get("premiumExpiresAt")
    if expires is None:
        return True
    if isinstance(expires, datetime):
        return expires > datetime.utcnow()
    try:
        exp_dt = datetime.fromisoformat(str(expires).replace("Z", "+00:00"))
        return exp_dt.replace(tzinfo=None) > datetime.utcnow()
    except (TypeError, ValueError):
        return status == "active"


def premium_payload_from_row(row: dict[str, Any]) -> dict[str, Any]:
    active = is_premium_active(row)
    expires = row.get("premiumExpiresAt")
    return {
        "premiumStatus": normalize_premium_status(row.get("premiumStatus")),
        "premiumActive": active,
        "premiumExpiresAt": expires.isoformat() if isinstance(expires, datetime) else expires,
    }


def require_verified_politician_row(cursor, token: str | None = None) -> dict[str, Any] | None:
    """Verified politician row from politician or linked citizen JWT."""
    from logic.jwt_auth import bearer_token_from_request

    auth = token if token is not None else bearer_token_from_request()
    row = load_approved_politician_for_submission(cursor, auth)
    if not row:
        return None
    if str(row.get("accountStatus") or "") != APPROVED_POLITICIAN_STATUS:
        return None
    return row


def require_premium_politician_row(cursor, token: str | None = None) -> tuple[dict[str, Any] | None, str | None]:
    """
    Returns (row, error_message).
    row is set when verified + premium; error explains denial otherwise.
    """
    row = require_verified_politician_row(cursor, token)
    if not row:
        return None, PREMIUM_NOT_VERIFIED_ERROR
    if not is_premium_active(row):
        return None, PREMIUM_REQUIRED_ERROR
    if not row.get("figureID"):
        return None, "Public figure profile not linked."
    return row, None


def activate_premium(
    cursor,
    *,
    politician_id: int,
    subscription_id: str,
    plan: str | None,
    status: str,
    period_start: datetime | None,
    period_end: datetime | None,
) -> None:
    cursor.execute(
        """
        UPDATE politicianAccount SET
            premiumStatus = %(status)s,
            premiumExpiresAt = %(end)s,
            stripePremiumSubscriptionID = %(sub)s
        WHERE politicianID = %(pid)s
        """,
        {
            "status": normalize_premium_status(status) if status else "active",
            "end": period_end,
            "sub": subscription_id,
            "pid": politician_id,
        },
    )
    cursor.execute(
        """
        INSERT INTO politicianPremiumSubscription (
            politicianID, stripeSubscriptionID, plan, status,
            currentPeriodStart, currentPeriodEnd
        ) VALUES (
            %(pid)s, %(sub)s, %(plan)s, %(status)s, %(start)s, %(end)s
        )
        ON DUPLICATE KEY UPDATE
            plan = VALUES(plan),
            status = VALUES(status),
            currentPeriodStart = VALUES(currentPeriodStart),
            currentPeriodEnd = VALUES(currentPeriodEnd),
            updatedAt = CURRENT_TIMESTAMP
        """,
        {
            "pid": politician_id,
            "sub": subscription_id,
            "plan": plan,
            "status": status,
            "start": period_start,
            "end": period_end,
        },
    )


def deactivate_premium(cursor, *, politician_id: int, status: str = "canceled") -> None:
    cursor.execute(
        """
        UPDATE politicianAccount SET
            premiumStatus = %(status)s
        WHERE politicianID = %(pid)s
        """,
        {"status": normalize_premium_status(status), "pid": politician_id},
    )
