"""Shared politician account helpers (Milestone 4)."""
from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any

VALID_ACCOUNT_STATUSES = frozenset(
    {
        "registered",
        "payment_pending",
        "payment_received",
        "pending_verification",
        "verified",
        "rejected",
        "changes_requested",
    }
)

VALID_TERRITORY_TYPES = frozenset(
    {"municipality", "province", "region", "national"}
)

# Citizens see legacy admin figures and verified politician profiles only.
CITIZEN_VISIBLE_FIGURE_SQL = (
    " AND (publicFigure.isVerified = 1 OR publicFigure.politicianID IS NULL) "
)


SELF_VOTE_ERROR = "You cannot vote on your own public profile."

APPROVED_POLITICIAN_STATUS = "verified"
SUBMISSION_DENIED_ERROR = "approved politician required"
EXPORT_POLITICIAN_ONLY_ERROR = (
    "Data export is available for verified politicians only."
)


def load_active_citizen(cursor, user_id: int) -> dict | None:
    cursor.execute(
        """
        SELECT userID, email, verified, accountDeletedAt
        FROM users
        WHERE userID = %(id)s
        """,
        {"id": int(user_id)},
    )
    row = cursor.fetchone()
    if not row or row.get("accountDeletedAt"):
        return None
    if not normalize_bit(row.get("verified")):
        return None
    return row


def load_approved_politician_row(cursor, politician_id: int) -> dict | None:
    cursor.execute(
        """
        SELECT *
        FROM politicianAccount
        WHERE politicianID = %(id)s
          AND accountStatus = %(status)s
        """,
        {"id": int(politician_id), "status": APPROVED_POLITICIAN_STATUS},
    )
    return cursor.fetchone()


def load_approved_politician_for_submission(cursor, auth_token: str) -> dict | None:
    """
    Resolve an approved politician account from a citizen JWT or politician JWT.
    Returns None when the caller is unauthenticated or not an approved politician.
    """
    from logic.jwt_auth import decode_citizen_user_id, decode_politician_id

    token = (auth_token or "").strip()
    if not token:
        return None

    try:
        politician_id = decode_politician_id(token)
        row = load_approved_politician_row(cursor, politician_id)
        return row
    except ValueError:
        pass
    except Exception:
        return None

    try:
        user_id = decode_citizen_user_id(token)
    except Exception:
        return None

    citizen = load_active_citizen(cursor, user_id)
    if not citizen:
        return None

    cursor.execute(
        """
        SELECT *
        FROM politicianAccount
        WHERE linkedUserID = %(uid)s
          AND accountStatus = %(status)s
        ORDER BY politicianID DESC
        LIMIT 1
        """,
        {"uid": int(user_id), "status": APPROVED_POLITICIAN_STATUS},
    )
    return cursor.fetchone()


def validate_submission_cities(politician_row: dict, city_ids: list[int]) -> str | None:
    """Municipality politicians may only target their territory city."""
    if not city_ids:
        return "cityID required"
    territory_type = (politician_row.get("territoryType") or "").lower()
    territory_city = politician_row.get("territoryCityID")
    if territory_type == "municipality" and territory_city:
        invalid = [cid for cid in city_ids if int(cid) != int(territory_city)]
        if invalid:
            return "city outside politician territory"
    return None


def citizen_owns_verified_public_figure(
    cursor,
    user_id: int,
    figure_id: int,
) -> bool:
    """True when the voter owns this verified politician public figure."""
    cursor.execute(
        """
        SELECT 1 AS ok
        FROM publicFigure pf
        INNER JOIN politicianAccount pa ON pa.politicianID = pf.politicianID
        WHERE pf.figureID = %(fid)s
          AND pa.accountStatus = 'verified'
          AND pa.linkedUserID = %(uid)s
        LIMIT 1
        """,
        {"uid": int(user_id), "fid": int(figure_id)},
    )
    return cursor.fetchone() is not None


def own_figure_ids_for_user(
    cursor,
    user_id: int,
    figure_ids: list[int],
) -> set[int]:
    if not user_id or not figure_ids:
        return set()
    unique_ids = sorted({int(fid) for fid in figure_ids})
    placeholders = ", ".join(["%s"] * len(unique_ids))
    cursor.execute(
        f"""
        SELECT pf.figureID
        FROM publicFigure pf
        INNER JOIN politicianAccount pa ON pa.politicianID = pf.politicianID
        WHERE pf.figureID IN ({placeholders})
          AND pa.accountStatus = 'verified'
          AND pa.linkedUserID = %s
        """,
        [*unique_ids, int(user_id)],
    )
    rows = cursor.fetchall() or []
    return {int(row["figureID"]) for row in rows if row.get("figureID") is not None}


def resolve_linked_citizen_user_id_from_request() -> int | None:
    """Optional citizen JWT on politician signup links the application."""
    from logic.jwt_auth import bearer_token_from_request, decode_citizen_user_id

    token = bearer_token_from_request()
    if not token:
        return None
    try:
        return decode_citizen_user_id(token)
    except Exception:
        return None


def link_politician_account_to_citizen_by_email(cursor, politician_id: int, email: str) -> None:
    """Backfill linkedUserID when a legacy application shares a unique citizen email."""
    cursor.execute(
        """
        SELECT userID FROM users
        WHERE LOWER(email) = LOWER(%(email)s)
        LIMIT 1
        """,
        {"email": (email or "").strip()},
    )
    user_row = cursor.fetchone()
    if not user_row:
        return
    cursor.execute(
        """
        UPDATE politicianAccount
        SET linkedUserID = %(uid)s
        WHERE politicianID = %(pid)s
          AND linkedUserID IS NULL
        """,
        {"uid": int(user_row["userID"]), "pid": int(politician_id)},
    )


def add_working_days(start: datetime, days: int) -> datetime:
    current = start
    added = 0
    while added < days:
        current += timedelta(days=1)
        if current.weekday() < 5:
            added += 1
    return current


def normalize_bit(value: Any) -> int:
    if value is None:
        return 0
    if isinstance(value, bytes):
        return 1 if value in (b"\x01", b"\x01\x00") else 0
    if value is True:
        return 1
    if value is False:
        return 0
    try:
        return int(value)
    except (TypeError, ValueError):
        return 0


def serialize_politician_row(row: dict[str, Any]) -> dict[str, Any]:
    submitted = row.get("submittedAt")
    decision = row.get("decisionAt")
    sla_due = row.get("slaDueAt")
    status = str(row.get("accountStatus") or "payment_pending")
    from logic.politician_stripe import normalize_payment_status

    payment_status = normalize_payment_status(row.get("paymentStatus"))
    paid_at = row.get("paidAt")

    if status == "pending_verification" and payment_status == "paid":
        public_status = "pending_verification"
    elif status == "payment_pending":
        public_status = "payment_pending"
    elif status in VALID_ACCOUNT_STATUSES:
        public_status = status
    else:
        public_status = "payment_pending"

    sla_overdue = False
    if sla_due and status in ("pending_verification", "payment_received"):
        due_dt = sla_due if isinstance(sla_due, datetime) else datetime.fromisoformat(str(sla_due))
        sla_overdue = datetime.utcnow() > due_dt

    from logic.politician_premium_service import premium_payload_from_row

    base = {
        "id": int(row["politicianID"]),
        "fullName": row.get("fullName") or "",
        "email": row.get("email") or "",
        "role": row.get("role") or "",
        "organization": row.get("organization") or "",
        "territoryType": row.get("territoryType") or "",
        "territoryLabel": row.get("territoryLabel") or "",
        "officialSourceUrl": row.get("officialSourceUrl"),
        "pictureUrl": row.get("picture"),
        "status": public_status,
        "paymentStatus": payment_status,
        "paidAt": paid_at.isoformat() if isinstance(paid_at, datetime) else paid_at,
        "submittedAt": submitted.isoformat() if isinstance(submitted, datetime) else submitted,
        "decisionAt": decision.isoformat() if isinstance(decision, datetime) else decision,
        "internalNotes": row.get("internalNotes"),
        "paymentReference": row.get("stripeCheckoutSessionID") or row.get("stripePaymentIntentID"),
        "figureId": int(row["figureID"]) if row.get("figureID") else None,
        "linkedUserId": int(row["linkedUserID"]) if row.get("linkedUserID") else None,
        "slaDueAt": sla_due.isoformat() if isinstance(sla_due, datetime) else sla_due,
        "slaOverdue": sla_overdue,
    }
    base.update(premium_payload_from_row(row))
    return base


def politician_session_payload(row: dict[str, Any], token: str) -> dict[str, Any]:
    base = serialize_politician_row(row)
    return {
        "token": token,
        "email": base["email"],
        "fullName": base["fullName"],
        "status": base["status"],
        "figureId": base["figureId"],
        "premiumActive": base.get("premiumActive", False),
        "premiumStatus": base.get("premiumStatus", "none"),
    }


def record_status_history(
    cursor,
    *,
    politician_id: int,
    status: str,
    note: str | None = None,
    admin_id: int | None = None,
) -> None:
    cursor.execute(
        """
        INSERT INTO politicianStatusHistory
            (politicianID, status, note, changedByAdminID)
        VALUES (%(pid)s, %(status)s, %(note)s, %(admin)s)
        """,
        {
            "pid": politician_id,
            "status": status,
            "note": note,
            "admin": admin_id,
        },
    )


def fetch_status_history(cursor, politician_id: int) -> list[dict[str, Any]]:
    cursor.execute(
        """
        SELECT status, note, changedAt
        FROM politicianStatusHistory
        WHERE politicianID = %(pid)s
        ORDER BY changedAt ASC, historyID ASC
        """,
        {"pid": politician_id},
    )
    rows = cursor.fetchall() or []
    history: list[dict[str, Any]] = []
    for row in rows:
        changed = row.get("changedAt")
        history.append(
            {
                "at": changed.isoformat() if isinstance(changed, datetime) else changed,
                "status": row.get("status"),
                "note": row.get("note"),
            }
        )
    return history


def validate_politician_signup_email(
    cursor,
    email: str,
    linked_user_id: int | None,
) -> tuple[bool, str | None]:
    """
    Politician signup email rules:
    - Always block duplicate politicianAccount emails.
    - With citizen JWT: allow the logged-in citizen's own users.email.
    - Without citizen JWT (web): block any email already in users.
    - Block citizen email that belongs to a different user.
    """
    normalized = (email or "").strip().lower()
    if not normalized:
        return False, "invalid email"

    cursor.execute(
        """
        SELECT politicianID, accountStatus FROM politicianAccount
        WHERE LOWER(email) = LOWER(%(email)s) LIMIT 1
        """,
        {"email": normalized},
    )
    existing = cursor.fetchone()
    if existing:
        status = str(existing.get("accountStatus") or "").strip().lower()
        if status != "rejected":
            return False, "email already registered"

    cursor.execute(
        """
        SELECT userID FROM users
        WHERE LOWER(email) = LOWER(%(email)s) LIMIT 1
        """,
        {"email": normalized},
    )
    user_row = cursor.fetchone()
    if not user_row:
        return True, None

    if linked_user_id is None:
        return False, "email already registered"

    if int(user_row["userID"]) != int(linked_user_id):
        return False, "email already registered"

    return True, None


def email_exists_anywhere(cursor, email: str) -> bool:
    """Deprecated — prefer validate_politician_signup_email."""
    ok, _ = validate_politician_signup_email(cursor, email, linked_user_id=None)
    return not ok


def resolve_territory_city_id(cursor, territory_type: str, territory_label: str) -> int | None:
    if territory_type != "municipality":
        return None
    label = (territory_label or "").strip()
    if not label:
        return None
    cursor.execute(
        """
        SELECT cityID FROM city
        WHERE LOWER(cityName) = LOWER(%(name)s)
        ORDER BY cityID ASC LIMIT 1
        """,
        {"name": label},
    )
    row = cursor.fetchone()
    return int(row["cityID"]) if row else None
