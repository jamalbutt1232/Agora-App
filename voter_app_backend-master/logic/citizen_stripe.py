"""Stripe Checkout for citizen premium subscriptions."""
from __future__ import annotations

import logging
from typing import Any

import stripe

from logic.app_config import stripe_secret_key
from logic.db import DB
from logic.politician_stripe import stripe_configured
from logic.sql_errors import log_handler_error

logger = logging.getLogger(__name__)


def _refresh_stripe_key() -> None:
    key = stripe_secret_key()
    if key:
        stripe.api_key = key


def citizen_checkout_completed(session_id: str) -> dict[str, Any]:
    """
    Webhook handler: link Stripe customer and record premium subscription.
    Uses the app DB pool with explicit commit/rollback.
    """
    if not stripe_configured():
        return {"ok": False, "error": "stripe not configured"}

    _refresh_stripe_key()
    try:
        session = stripe.checkout.Session.retrieve(session_id)
    except stripe.StripeError as exc:
        logger.warning("Stripe session retrieve failed for %s: %s", session_id, exc)
        log_handler_error(exc)
        return {"ok": False, "error": "stripe session lookup failed"}

    customer_details = session.get("customer_details") or {}
    customer_email = (customer_details.get("email") or "").strip().lower()
    if not customer_email:
        return {"ok": False, "error": "missing customer email"}

    customer_id = session.get("customer")
    subscription_id = session.get("subscription")
    if not subscription_id:
        return {"ok": False, "error": "missing subscription"}

    try:
        subscription_data = stripe.Subscription.retrieve(subscription_id)
    except stripe.StripeError as exc:
        logger.warning(
            "Stripe subscription retrieve failed for %s: %s", subscription_id, exc
        )
        log_handler_error(exc)
        return {"ok": False, "error": "stripe subscription lookup failed"}

    conn = DB.connection.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "SELECT userID FROM users WHERE email = %(email)s",
            {"email": customer_email},
        )
        row = cursor.fetchone()
        if row is None:
            return {"ok": False, "error": "no user for checkout email"}

        user_id = row[0]

        cursor.execute(
            """
            UPDATE users SET stripeCustomerID = %(customerID)s
            WHERE email = %(email)s AND stripeCustomerID IS NULL
            """,
            {"email": customer_email, "customerID": customer_id},
        )

        plan_id = subscription_data["items"]["data"][0]["price"]["id"]
        cursor.execute(
            """
            INSERT INTO premiumSubscription (
                userID, subscriptionID, subscriptionStart, subscriptionEnd,
                plan, repeatableStripeCustomerID, subscriptionStatus
            )
            VALUES (
                %(userID)s, %(subID)s, FROM_UNIXTIME(%(subStart)s),
                FROM_UNIXTIME(%(subEnd)s), %(plan)s,
                %(repeatableStripeCustomerID)s, %(subscriptionStatus)s
            )
            """,
            {
                "userID": user_id,
                "subID": subscription_id,
                "subStart": subscription_data["current_period_start"],
                "subEnd": subscription_data["current_period_end"],
                "plan": plan_id,
                "repeatableStripeCustomerID": customer_id,
                "subscriptionStatus": subscription_data["status"],
            },
        )

        cursor.execute(
            "UPDATE users SET premiumUser = 1 WHERE userID = %(userID)s",
            {"userID": user_id},
        )
        conn.commit()
        return {"ok": True}
    except Exception:
        conn.rollback()
        logger.exception("citizen checkout webhook failed for session %s", session_id)
        raise
    finally:
        cursor.close()
        conn.close()
