"""Stripe Checkout for politician participation fee (Milestone 4)."""
from __future__ import annotations

import time
from datetime import datetime
from typing import Any

import stripe

from logic.app_config import (
    stripe_politician_fee_amount,
    stripe_politician_fee_currency,
    stripe_secret_key,
    web_portal_base_url,
)
from logic.db import DB
from logic.politician_service import add_working_days, record_status_history

_PAYMENT_TYPE = "politician_registration"
_CHECKOUT_ALLOWED_STATUSES = frozenset(
    {"payment_pending", "registered", "changes_requested"}
)
# politician_id -> list of unix timestamps (in-process rate limit)
_checkout_attempts: dict[int, list[float]] = {}
_MAX_CHECKOUT_PER_HOUR = 5


def stripe_configured() -> bool:
    key = (stripe_secret_key() or "").strip()
    return key.startswith("sk_test_") or key.startswith("sk_live_")


def stripe_config_error() -> str | None:
    """Human-readable hint when Stripe env vars are missing or swapped."""
    secret = (stripe_secret_key() or "").strip()
    if not secret:
        return "STRIPE_SECRET_KEY is not set in backend .env"
    if secret.startswith("pk_"):
        return (
            "STRIPE_SECRET_KEY looks like a publishable key (pk_…). "
            "Use sk_test_… or sk_live_… in STRIPE_SECRET_KEY and pk_… in STRIPE_PUBLISHABLE_KEY."
        )
    if not stripe_configured():
        return "STRIPE_SECRET_KEY must start with sk_test_ or sk_live_"
    return None


def _refresh_stripe_key() -> None:
    key = stripe_secret_key()
    if key:
        stripe.api_key = key


def _rate_limit_check(politician_id: int) -> bool:
    """Return True if checkout is allowed (under hourly limit)."""
    now = time.time()
    window = now - 3600
    attempts = [t for t in _checkout_attempts.get(politician_id, []) if t > window]
    _checkout_attempts[politician_id] = attempts
    return len(attempts) < _MAX_CHECKOUT_PER_HOUR


def _record_checkout_attempt(politician_id: int) -> None:
    _checkout_attempts.setdefault(politician_id, []).append(time.time())


def _load_politician_row(cursor, politician_id: int) -> dict[str, Any] | None:
    cursor.execute(
        "SELECT * FROM politicianAccount WHERE politicianID = %(id)s",
        {"id": politician_id},
    )
    return cursor.fetchone()


def _can_start_checkout(row: dict[str, Any]) -> tuple[bool, str | None]:
    if str(row.get("paymentStatus") or "").lower() == "paid":
        return False, "payment already completed"
    status = str(row.get("accountStatus") or "")
    if status not in _CHECKOUT_ALLOWED_STATUSES:
        return False, "account is not awaiting payment"
    return True, None


def mark_politician_paid(
    politician_id: int,
    *,
    session_id: str | None = None,
    payment_intent_id: str | None = None,
    customer_id: str | None = None,
    note: str = "Participation fee received via Stripe",
) -> dict[str, Any]:
    """
    Idempotent: only transitions unpaid → paid + pending_verification once.
    Returns {ok, status, alreadyPaid}.
    """
    conn = DB.connection.get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        row = _load_politician_row(cursor, politician_id)
        if not row:
            return {"ok": False, "error": "account not found"}

        if str(row.get("paymentStatus") or "").lower() == "paid":
            conn.close()
            return {
                "ok": True,
                "status": str(row.get("accountStatus") or "pending_verification"),
                "alreadyPaid": True,
            }

        now = datetime.utcnow()
        sla_due = add_working_days(now, 5)
        cursor.execute(
            """
            UPDATE politicianAccount SET
                paymentStatus = 'paid',
                accountStatus = 'pending_verification',
                slaDueAt = %(sla)s,
                decisionAt = NULL,
                decidedByAdminID = NULL,
                stripeCheckoutSessionID = COALESCE(%(session)s, stripeCheckoutSessionID),
                stripePaymentIntentID = COALESCE(%(intent)s, stripePaymentIntentID),
                stripeCustomerID = COALESCE(%(customer)s, stripeCustomerID)
            WHERE politicianID = %(pid)s
              AND paymentStatus != 'paid'
            """,
            {
                "sla": sla_due,
                "session": session_id,
                "intent": payment_intent_id,
                "customer": customer_id,
                "pid": politician_id,
            },
        )
        if cursor.rowcount == 0:
            row = _load_politician_row(cursor, politician_id)
            conn.close()
            return {
                "ok": True,
                "status": str(
                    row.get("accountStatus") if row else "pending_verification"
                ),
                "alreadyPaid": True,
            }

        record_status_history(
            cursor,
            politician_id=politician_id,
            status="pending_verification",
            note=note,
        )
        conn.commit()
        conn.close()
        return {"ok": True, "status": "pending_verification", "alreadyPaid": False}
    except Exception as exc:
        conn.close()
        return {"ok": False, "error": str(exc)}


def _session_metadata_matches(session: dict[str, Any], politician_id: int) -> bool:
    meta = session.get("metadata") or {}
    if meta.get("payment_type") != _PAYMENT_TYPE:
        return False
    try:
        return int(meta.get("politicianID") or 0) == int(politician_id)
    except (TypeError, ValueError):
        return False


def _extract_stripe_ids(session: dict[str, Any]) -> tuple[str | None, str | None, str | None]:
    session_id = session.get("id")
    payment_intent = session.get("payment_intent")
    if isinstance(payment_intent, dict):
        payment_intent = payment_intent.get("id")
    customer = session.get("customer")
    if isinstance(customer, dict):
        customer = customer.get("id")
    return session_id, payment_intent, customer


def politician_checkout_completed(session_id: str) -> dict[str, Any]:
    """Webhook / RQ worker: verify Stripe session and mark politician paid."""
    if not stripe_configured():
        return {"ok": False, "error": "stripe not configured"}
    _refresh_stripe_key()
    try:
        session = stripe.checkout.Session.retrieve(session_id)
    except stripe.StripeError as exc:
        return {"ok": False, "error": str(exc)}

    if session.get("payment_status") != "paid":
        return {"ok": False, "error": "payment not completed"}

    meta = session.get("metadata") or {}
    if meta.get("payment_type") != _PAYMENT_TYPE:
        return {"ok": False, "error": "not a politician registration session"}

    try:
        politician_id = int(meta.get("politicianID"))
    except (TypeError, ValueError):
        return {"ok": False, "error": "invalid politicianID in metadata"}

    sid, intent, customer = _extract_stripe_ids(session)
    return mark_politician_paid(
        politician_id,
        session_id=sid,
        payment_intent_id=intent,
        customer_id=customer,
        note="Participation fee received via Stripe webhook",
    )


def complete_politician_checkout_session(
    politician_id: int,
    session_id: str,
) -> dict[str, Any]:
    """Success-page confirmation: verify session belongs to politician and is paid."""
    if not session_id or not str(session_id).strip():
        return {"ok": False, "error": "session_id required"}
    if not stripe_configured():
        return {"ok": False, "error": "stripe not configured"}

    _refresh_stripe_key()
    try:
        session = stripe.checkout.Session.retrieve(str(session_id).strip())
    except stripe.StripeError as exc:
        return {"ok": False, "error": str(exc)}

    if session.get("payment_status") != "paid":
        return {"ok": False, "error": "payment not completed"}

    if not _session_metadata_matches(session, politician_id):
        return {"ok": False, "error": "session does not belong to this account"}

    sid, intent, customer = _extract_stripe_ids(session)
    result = mark_politician_paid(
        politician_id,
        session_id=sid,
        payment_intent_id=intent,
        customer_id=customer,
        note="Participation fee confirmed after Stripe redirect",
    )
    if not result.get("ok"):
        return result
    return {"ok": True, "status": result.get("status", "pending_verification")}


def create_politician_checkout_session(politician_id: int) -> dict[str, Any]:
    """Create Stripe Checkout Session; fee amount from server env only."""
    if not stripe_configured():
        return {
            "ok": False,
            "error": stripe_config_error() or "stripe not configured",
            "checkoutUrl": None,
        }

    if not _rate_limit_check(politician_id):
        return {"ok": False, "error": "too many checkout attempts; try again later", "checkoutUrl": None}

    conn = DB.connection.get_connection()
    cursor = conn.cursor(dictionary=True)
    row = _load_politician_row(cursor, politician_id)
    conn.close()

    if not row:
        return {"ok": False, "error": "account not found", "checkoutUrl": None}

    allowed, err = _can_start_checkout(row)
    if not allowed:
        return {"ok": False, "error": err, "checkoutUrl": None}

    email = (row.get("email") or "").strip()
    if not email:
        return {"ok": False, "error": "account email missing", "checkoutUrl": None}

    _refresh_stripe_key()
    portal = web_portal_base_url()
    amount = stripe_politician_fee_amount()
    currency = stripe_politician_fee_currency()

    try:
        session = stripe.checkout.Session.create(
            mode="payment",
            customer_email=email,
            line_items=[
                {
                    "price_data": {
                        "currency": currency,
                        "unit_amount": amount,
                        "product_data": {
                            "name": "Agora Politician Participation Fee",
                            "description": (
                                "One-time registration fee before profile verification"
                            ),
                        },
                    },
                    "quantity": 1,
                }
            ],
            success_url=(
                f"{portal}/politician/payment/success"
                f"?session_id={{CHECKOUT_SESSION_ID}}"
            ),
            cancel_url=f"{portal}/politician/payment?cancelled=1",
            metadata={
                "payment_type": _PAYMENT_TYPE,
                "politicianID": str(politician_id),
            },
        )
    except stripe.StripeError as exc:
        return {"ok": False, "error": str(exc), "checkoutUrl": None}

    _record_checkout_attempt(politician_id)
    return {
        "ok": True,
        "checkoutUrl": session.url,
        "sessionId": session.id,
    }
