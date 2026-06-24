"""Politician application submission guards (one active application per citizen)."""
from __future__ import annotations

from typing import Any

# Statuses that block a new politician registration for the same citizen.
BLOCKING_POLITICIAN_APPLICATION_STATUSES = frozenset(
    {
        "payment_pending",
        "payment_received",
        "pending_verification",
        "verified",
        "changes_requested",
    }
)

DUPLICATE_APPLICATION_ERROR = (
    "Your application has already been submitted. "
    "The Agora verification team will respond within 5 working days."
)


def _normalize_status(value: Any) -> str:
    return str(value or "").strip().lower()


def validate_politician_application_submission(
    cursor,
    linked_user_id: int | None,
) -> tuple[bool, str | None]:
    """
    Block duplicate submissions while an application is active.
    Rejected applications do not block resubmission.
    """
    if linked_user_id is None:
        return True, None

    cursor.execute(
        """
        SELECT politicianID, accountStatus
        FROM politicianAccount
        WHERE linkedUserID = %(uid)s
        ORDER BY submittedAt DESC, politicianID DESC
        """,
        {"uid": int(linked_user_id)},
    )
    rows = cursor.fetchall() or []
    for row in rows:
        status = _normalize_status(row.get("accountStatus"))
        if status in BLOCKING_POLITICIAN_APPLICATION_STATUSES:
            return False, DUPLICATE_APPLICATION_ERROR
    return True, None


def clear_rejected_politician_email(cursor, email: str) -> None:
    """Remove rejected rows so the same email can register again."""
    normalized = (email or "").strip().lower()
    if not normalized:
        return
    cursor.execute(
        """
        DELETE FROM politicianAccount
        WHERE LOWER(email) = LOWER(%(email)s)
          AND accountStatus = 'rejected'
        """,
        {"email": normalized},
    )
