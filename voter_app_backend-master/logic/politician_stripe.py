"""Stripe Checkout for politician participation fee (Milestone 4)."""
from __future__ import annotations

import logging
import time
from datetime import datetime
from typing import Any

import stripe

from logic.app_config import (
    mobile_payment_cancel_url,
    mobile_payment_success_url,
    stripe_politician_fee_amount,
    stripe_politician_fee_currency,
    stripe_secret_key,
    web_portal_base_url,
)
from logic.db import DB
from logic.politician_service import add_working_days, record_status_history
from logic.sql_errors import log_handler_error

logger = logging.getLogger(__name__)

_PAYMENT_TYPE = "politician_registration"
_CHECKOUT_ALLOWED_STATUSES = frozenset(
    {"payment_pending", "registered", "changes_requested"}
)
# politician_id -> list of unix timestamps (in-process rate limit)
_checkout_attempts: dict[int, list[float]] = {}
_MAX_CHECKOUT_PER_HOUR = 5


def normalize_payment_status(value: Any) -> str:
    """Map DB/API values to unpaid | paid | failed."""
    status = str(value or "").strip().lower()
    if status in ("paid", "failed"):
        return status
    return "unpaid"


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


def _politician_id_from_metadata(meta: dict[str, Any] | None) -> int | None:
    if not meta or meta.get("payment_type") != _PAYMENT_TYPE:
        return None
    try:
        return int(meta.get("politicianID"))
    except (TypeError, ValueError):
        return None


def _can_start_checkout(row: dict[str, Any]) -> tuple[bool, str | None]:
    if normalize_payment_status(row.get("paymentStatus")) == "paid":
        return False, "payment already completed"
    status = str(row.get("accountStatus") or "")
    if status not in _CHECKOUT_ALLOWED_STATUSES:
        return False, "account is not awaiting payment"
    return True, None


def _persist_checkout_session(
    politician_id: int,
    session_id: str,
    customer_id: str | None = None,
) -> None:
    """Store Stripe session refs; keep paymentStatus unpaid/failed until webhook."""
    conn = DB.connection.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            """
            UPDATE politicianAccount SET
                stripeCheckoutSessionID = %(session)s,
                stripeCustomerID = COALESCE(%(customer)s, stripeCustomerID)
            WHERE politicianID = %(pid)s
            """,
            {
                "session": session_id,
                "customer": customer_id,
                "pid": politician_id,
            },
        )
        conn.commit()
    except Exception:
        conn.rollback()
        logger.exception(
            "persist checkout session failed for politician %s", politician_id
        )
    finally:
        conn.close()


def mark_politician_paid(
    politician_id: int,
    *,
    session_id: str | None = None,
    payment_intent_id: str | None = None,
    customer_id: str | None = None,
    note: str = "Participation fee received via Stripe",
) -> dict[str, Any]:
    """
    Idempotent: only transitions to paid + pending_verification once.
    Returns {ok, status, alreadyPaid} or {ok:false, error, notFound?}.
    """
    conn = DB.connection.get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        row = _load_politician_row(cursor, politician_id)
        if not row:
            return {"ok": False, "error": "account not found", "notFound": True}

        if normalize_payment_status(row.get("paymentStatus")) == "paid":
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
                paidAt = %(paidAt)s,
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
                "paidAt": now,
                "sla": sla_due,
                "session": session_id,
                "intent": payment_intent_id,
                "customer": customer_id,
                "pid": politician_id,
            },
        )
        if cursor.rowcount == 0:
            row = _load_politician_row(cursor, politician_id)
            if not row:
                return {"ok": False, "error": "account not found", "notFound": True}
            if normalize_payment_status(row.get("paymentStatus")) != "paid":
                return {"ok": False, "error": "payment update failed"}
            return {
                "ok": True,
                "status": str(row.get("accountStatus") or "pending_verification"),
                "alreadyPaid": True,
            }

        record_status_history(
            cursor,
            politician_id=politician_id,
            status="pending_verification",
            note=note,
        )
        conn.commit()
        return {"ok": True, "status": "pending_verification", "alreadyPaid": False}
    except Exception:
        conn.rollback()
        logger.exception("mark_politician_paid failed for politician %s", politician_id)
        return {"ok": False, "error": "payment update failed"}
    finally:
        conn.close()


def mark_politician_payment_failed(
    politician_id: int,
    *,
    payment_intent_id: str | None = None,
    note: str = "Participation fee payment failed via Stripe",
) -> dict[str, Any]:
    """Set failed + payment_pending; idempotent when already paid."""
    conn = DB.connection.get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        row = _load_politician_row(cursor, politician_id)
        if not row:
            return {"ok": False, "error": "account not found", "notFound": True}

        if normalize_payment_status(row.get("paymentStatus")) == "paid":
            return {
                "ok": True,
                "status": str(row.get("accountStatus") or "pending_verification"),
                "alreadyPaid": True,
            }

        cursor.execute(
            """
            UPDATE politicianAccount SET
                paymentStatus = 'failed',
                accountStatus = 'payment_pending',
                stripePaymentIntentID = COALESCE(%(intent)s, stripePaymentIntentID)
            WHERE politicianID = %(pid)s
              AND paymentStatus != 'paid'
            """,
            {"intent": payment_intent_id, "pid": politician_id},
        )
        if cursor.rowcount == 0:
            row = _load_politician_row(cursor, politician_id)
            if not row:
                return {"ok": False, "error": "account not found", "notFound": True}
            if normalize_payment_status(row.get("paymentStatus")) == "paid":
                return {
                    "ok": True,
                    "status": str(row.get("accountStatus") or "pending_verification"),
                    "alreadyPaid": True,
                }
            return {"ok": False, "error": "payment update failed"}

        record_status_history(
            cursor,
            politician_id=politician_id,
            status="payment_pending",
            note=note,
        )
        conn.commit()
        return {"ok": True, "status": "payment_pending", "paymentStatus": "failed"}
    except Exception:
        conn.rollback()
        logger.exception(
            "mark_politician_payment_failed for politician %s", politician_id
        )
        return {"ok": False, "error": "payment update failed"}
    finally:
        conn.close()


def _session_metadata_matches(session: dict[str, Any], politician_id: int) -> bool:
    meta = session.get("metadata") or {}
    if meta.get("payment_type") != _PAYMENT_TYPE:
        return False
    try:
        return int(meta.get("politicianID") or 0) == int(politician_id)
    except (TypeError, ValueError):
        return False


def _extract_stripe_ids(session: Any) -> tuple[str | None, str | None, str | None]:
    def _get(key: str) -> Any:
        if isinstance(session, dict):
            return session.get(key)
        return getattr(session, key, None)

    session_id = _get("id")
    payment_intent = _get("payment_intent")
    if isinstance(payment_intent, dict):
        payment_intent = payment_intent.get("id")
    customer = _get("customer")
    if isinstance(customer, dict):
        customer = customer.get("id")
    return session_id, payment_intent, customer


def politician_checkout_completed(session_id: str) -> dict[str, Any]:
    """Webhook: checkout.session.completed for politician registration."""
    if not stripe_configured():
        return {"ok": False, "error": "stripe not configured"}
    _refresh_stripe_key()
    try:
        session = stripe.checkout.Session.retrieve(session_id)
    except stripe.StripeError as exc:
        log_handler_error(exc)
        return {"ok": False, "error": "stripe session lookup failed"}

    if session.get("payment_status") != "paid":
        return {"ok": False, "error": "payment not completed"}

    politician_id = _politician_id_from_metadata(session.get("metadata") or {})
    if politician_id is None:
        return {"ok": False, "error": "not a politician registration session"}

    sid, intent, customer = _extract_stripe_ids(session)
    return mark_politician_paid(
        politician_id,
        session_id=sid,
        payment_intent_id=intent,
        customer_id=customer,
        note="Participation fee received via Stripe webhook",
    )


def politician_payment_intent_succeeded(payment_intent_id: str) -> dict[str, Any]:
    """Webhook: payment_intent.succeeded for politician registration."""
    if not stripe_configured():
        return {"ok": False, "error": "stripe not configured"}
    _refresh_stripe_key()
    try:
        intent = stripe.PaymentIntent.retrieve(payment_intent_id)
    except stripe.StripeError as exc:
        log_handler_error(exc)
        return {"ok": False, "error": "stripe payment intent lookup failed"}

    politician_id = _politician_id_from_metadata(intent.get("metadata") or {})
    if politician_id is None:
        return {"ok": True, "skipped": True}

    customer = intent.get("customer")
    if isinstance(customer, dict):
        customer = customer.get("id")

    return mark_politician_paid(
        politician_id,
        payment_intent_id=intent.get("id"),
        customer_id=customer,
        note="Participation fee received via Stripe payment_intent.succeeded",
    )


def politician_payment_intent_failed(payment_intent_id: str) -> dict[str, Any]:
    """Webhook: payment_intent.payment_failed for politician registration."""
    if not stripe_configured():
        return {"ok": False, "error": "stripe not configured"}
    _refresh_stripe_key()
    try:
        intent = stripe.PaymentIntent.retrieve(payment_intent_id)
    except stripe.StripeError as exc:
        log_handler_error(exc)
        return {"ok": False, "error": "stripe payment intent lookup failed"}

    politician_id = _politician_id_from_metadata(intent.get("metadata") or {})
    if politician_id is None:
        return {"ok": True, "skipped": True}

    return mark_politician_payment_failed(
        politician_id,
        payment_intent_id=intent.get("id"),
        note="Participation fee payment failed via Stripe webhook",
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
        log_handler_error(exc)
        return {"ok": False, "error": "stripe session lookup failed"}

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


def _checkout_redirect_urls(
    client: str = "web",
    *,
    success_url: str | None = None,
    cancel_url: str | None = None,
) -> tuple[str, str]:
    if client == "mobile":
        if success_url and cancel_url:
            ok_s, err_s = validate_mobile_checkout_redirect_url(success_url, kind="success")
            ok_c, err_c = validate_mobile_checkout_redirect_url(cancel_url, kind="cancel")
            if not ok_s:
                raise ValueError(err_s or "invalid success redirect url")
            if not ok_c:
                raise ValueError(err_c or "invalid cancel redirect url")
            return success_url.strip(), cancel_url.strip()
        return mobile_payment_success_url(), mobile_payment_cancel_url()
    portal = web_portal_base_url()
    return (
        f"{portal}/politician/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
        f"{portal}/politician/payment?cancelled=1",
    )


def validate_mobile_checkout_redirect_url(url: str, *, kind: str) -> tuple[bool, str | None]:
    """Allow mobile clients to supply Expo Go or custom-scheme Stripe return URLs."""
    from urllib.parse import urlparse

    if not url or not isinstance(url, str):
        return False, "invalid url"
    trimmed = url.strip()
    if len(trimmed) > 2048:
        return False, "url too long"
    try:
        parsed = urlparse(trimmed)
    except Exception:
        return False, "invalid url"
    scheme = (parsed.scheme or "").lower()
    if scheme not in ("votingapprn", "exp", "http", "https"):
        return False, "invalid redirect scheme"
    if kind == "success":
        if "politician/payment/success" not in trimmed:
            return False, "success url must target politician payment success path"
        upper = trimmed.upper()
        if "{CHECKOUT_SESSION_ID}" not in trimmed and "%7BCHECKOUT_SESSION_ID%7D" not in upper:
            return False, "success url must include CHECKOUT_SESSION_ID placeholder"
    elif kind == "cancel":
        if "politician/payment/cancel" not in trimmed:
            return False, "cancel url must target politician payment cancel path"
    else:
        return False, "unknown redirect kind"
    return True, None


def create_politician_checkout_session(
    politician_id: int,
    *,
    client: str = "web",
    success_url: str | None = None,
    cancel_url: str | None = None,
) -> dict[str, Any]:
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
    try:
        row = _load_politician_row(cursor, politician_id)
    finally:
        conn.close()

    if not row:
        return {"ok": False, "error": "account not found", "notFound": True, "checkoutUrl": None}

    allowed, err = _can_start_checkout(row)
    if not allowed:
        already_paid = normalize_payment_status(row.get("paymentStatus")) == "paid"
        return {
            "ok": False,
            "error": "already paid" if already_paid else err,
            "alreadyPaid": already_paid,
            "checkoutUrl": None,
        }

    email = (row.get("email") or "").strip()
    if not email:
        return {"ok": False, "error": "account email missing", "checkoutUrl": None}

    _refresh_stripe_key()
    try:
        success_url_final, cancel_url_final = _checkout_redirect_urls(
            client,
            success_url=success_url,
            cancel_url=cancel_url,
        )
    except ValueError as exc:
        return {"ok": False, "error": str(exc), "checkoutUrl": None}
    amount = stripe_politician_fee_amount()
    currency = stripe_politician_fee_currency()
    meta = {
        "payment_type": _PAYMENT_TYPE,
        "politicianID": str(politician_id),
    }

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
            success_url=success_url_final,
            cancel_url=cancel_url_final,
            metadata=meta,
            payment_intent_data={"metadata": meta},
        )
    except stripe.StripeError as exc:
        log_handler_error(exc)
        return {"ok": False, "error": "checkout failed", "checkoutUrl": None}

    sid, _, customer = _extract_stripe_ids(session)
    if sid:
        _persist_checkout_session(politician_id, sid, customer)

    _record_checkout_attempt(politician_id)
    return {
        "ok": True,
        "checkoutUrl": session.url,
        "sessionId": session.id,
    }

