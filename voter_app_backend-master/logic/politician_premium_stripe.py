"""Stripe Checkout for politician Premium subscription (Week 6)."""
from __future__ import annotations

import logging
import time
from datetime import datetime
from typing import Any

import stripe

from logic.app_config import (
    mobile_premium_cancel_url,
    mobile_premium_success_url,
    stripe_politician_premium_price_id,
    stripe_secret_key,
    web_portal_base_url,
)
from logic.db import DB
from logic.politician_premium_service import activate_premium, deactivate_premium, is_premium_active, premium_payload_from_row
from logic.politician_service import load_approved_politician_row
from logic.politician_stripe import stripe_config_error, stripe_configured
from logic.sql_errors import log_handler_error

logger = logging.getLogger(__name__)

_PAYMENT_TYPE = "politician_premium"
_checkout_attempts: dict[int, list[float]] = {}
_MAX_CHECKOUT_PER_HOUR = 5


def _refresh_stripe_key() -> None:
    key = stripe_secret_key()
    if key:
        stripe.api_key = key


def _rate_limit_check(politician_id: int) -> bool:
    now = time.time()
    window = now - 3600
    attempts = [t for t in _checkout_attempts.get(politician_id, []) if t > window]
    _checkout_attempts[politician_id] = attempts
    return len(attempts) < _MAX_CHECKOUT_PER_HOUR


def _record_checkout_attempt(politician_id: int) -> None:
    _checkout_attempts.setdefault(politician_id, []).append(time.time())


def _politician_id_from_metadata(meta: dict[str, Any] | None) -> int | None:
    if not meta or meta.get("payment_type") != _PAYMENT_TYPE:
        return None
    try:
        return int(meta.get("politicianID"))
    except (TypeError, ValueError):
        return None


def create_premium_checkout_session(politician_id: int, *, use_mobile_urls: bool = False) -> dict[str, Any]:
    err = stripe_config_error()
    if err:
        return {"checkoutUrl": None, "error": err}
    price_id = (stripe_politician_premium_price_id() or "").strip()
    if not price_id:
        return {"checkoutUrl": None, "error": "STRIPE_POLITICIAN_PREMIUM_PRICE_ID is not configured"}

    if not _rate_limit_check(politician_id):
        return {"checkoutUrl": None, "error": "too many checkout attempts; try again later"}

    conn = DB.connection.get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        row = load_approved_politician_row(cursor, politician_id)
        if not row:
            return {"checkoutUrl": None, "error": "verified politician account required"}
        if is_premium_active(row):
            return {"checkoutUrl": None, "error": "premium already active", "alreadyActive": True}

        _refresh_stripe_key()
        success_url = (
            mobile_premium_success_url()
            if use_mobile_urls
            else f"{web_portal_base_url()}/politician/premium/success?session_id={{CHECKOUT_SESSION_ID}}"
        )
        cancel_url = (
            mobile_premium_cancel_url()
            if use_mobile_urls
            else f"{web_portal_base_url()}/politician/premium"
        )

        session = stripe.checkout.Session.create(
            mode="subscription",
            line_items=[{"price": price_id, "quantity": 1}],
            success_url=success_url,
            cancel_url=cancel_url,
            customer_email=row.get("email"),
            metadata={
                "payment_type": _PAYMENT_TYPE,
                "politicianID": str(politician_id),
            },
            subscription_data={
                "metadata": {
                    "payment_type": _PAYMENT_TYPE,
                    "politicianID": str(politician_id),
                }
            },
        )
        _record_checkout_attempt(politician_id)
        return {"checkoutUrl": session.url, "sessionId": session.id}
    except stripe.StripeError as exc:
        log_handler_error(exc)
        return {"checkoutUrl": None, "error": "Stripe checkout failed"}
    finally:
        conn.close()


def politician_premium_checkout_completed(session_id: str) -> dict[str, Any]:
    """Webhook: checkout.session.completed for politician Premium subscription."""
    if not stripe_configured():
        return {"ok": False, "error": "stripe not configured"}
    _refresh_stripe_key()
    try:
        session = stripe.checkout.Session.retrieve(session_id)
    except stripe.StripeError as exc:
        log_handler_error(exc)
        return {"ok": False, "error": "stripe session lookup failed"}

    politician_id = _politician_id_from_metadata(session.get("metadata") or {})
    if politician_id is None:
        return {"ok": False, "error": "not a politician premium session"}

    subscription_id = session.get("subscription")
    if not subscription_id:
        return {"ok": False, "error": "missing subscription"}

    try:
        sub = stripe.Subscription.retrieve(subscription_id)
    except stripe.StripeError as exc:
        log_handler_error(exc)
        return {"ok": False, "error": "subscription lookup failed"}

    return _persist_subscription(politician_id, sub)


def politician_premium_subscription_updated(subscription_obj: dict[str, Any]) -> dict[str, Any]:
    politician_id = _politician_id_from_metadata(subscription_obj.get("metadata") or {})
    if politician_id is None:
        return {"ok": True, "skipped": True}
    return _persist_subscription(politician_id, subscription_obj)


def politician_premium_subscription_deleted(subscription_obj: dict[str, Any]) -> dict[str, Any]:
    politician_id = _politician_id_from_metadata(subscription_obj.get("metadata") or {})
    if politician_id is None:
        return {"ok": True, "skipped": True}

    conn = DB.connection.get_connection()
    cursor = conn.cursor()
    try:
        deactivate_premium(cursor, politician_id=politician_id, status="canceled")
        conn.commit()
        return {"ok": True, "status": "canceled"}
    except Exception:
        conn.rollback()
        logger.exception("premium subscription delete failed for politician %s", politician_id)
        return {"ok": False, "error": "subscription update failed"}
    finally:
        conn.close()


def complete_premium_checkout_session(politician_id: int, session_id: str) -> dict[str, Any]:
    """Confirm Premium subscription after Stripe redirect; backend remains source of truth."""
    sid = str(session_id or "").strip()
    if not sid:
        return {"ok": False, "error": "session_id required"}
    if not stripe_configured():
        return {"ok": False, "error": "stripe not configured"}

    conn = DB.connection.get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        row = load_approved_politician_row(cursor, politician_id)
        if not row:
            return {"ok": False, "error": "verified politician account required"}
        if is_premium_active(row):
            payload = premium_payload_from_row(row)
            return {"ok": True, "status": payload["premiumStatus"], "alreadyActive": True, **payload}
    finally:
        conn.close()

    _refresh_stripe_key()
    try:
        session = stripe.checkout.Session.retrieve(sid)
    except stripe.StripeError as exc:
        log_handler_error(exc)
        return {"ok": False, "error": "stripe session lookup failed"}

    meta_pid = _politician_id_from_metadata(session.get("metadata") or {})
    if meta_pid != int(politician_id):
        return {"ok": False, "error": "session does not belong to this account"}

    payment_status = str(session.get("payment_status") or "")
    if payment_status not in ("paid", "no_payment_required"):
        return {"ok": False, "error": "payment not completed"}

    result = politician_premium_checkout_completed(sid)
    if not result.get("ok"):
        return result

    conn = DB.connection.get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        row = load_approved_politician_row(cursor, politician_id)
        payload = premium_payload_from_row(row) if row else {}
    finally:
        conn.close()

    return {"ok": True, "status": result.get("status", "active"), **payload}


def _persist_subscription(politician_id: int, sub: dict[str, Any]) -> dict[str, Any]:
    status = str(sub.get("status") or "active")
    sub_id = str(sub.get("id") or "")
    items = (sub.get("items") or {}).get("data") or []
    plan = items[0]["price"]["id"] if items else None
    start = datetime.utcfromtimestamp(sub["current_period_start"]) if sub.get("current_period_start") else None
    end = datetime.utcfromtimestamp(sub["current_period_end"]) if sub.get("current_period_end") else None

    conn = DB.connection.get_connection()
    cursor = conn.cursor()
    try:
        activate_premium(
            cursor,
            politician_id=politician_id,
            subscription_id=sub_id,
            plan=plan,
            status=status,
            period_start=start,
            period_end=end,
        )
        conn.commit()
        return {"ok": True, "status": status}
    except Exception:
        conn.rollback()
        logger.exception("persist premium subscription failed for politician %s", politician_id)
        return {"ok": False, "error": "subscription update failed"}
    finally:
        conn.close()
