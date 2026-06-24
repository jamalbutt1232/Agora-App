"""Citizen-authenticated politician payment endpoints for the mobile app."""
from __future__ import annotations

from flask import jsonify, request
from flask_restful import Resource

from logic.app_config import (
    stripe_politician_fee_amount,
    stripe_politician_fee_currency,
)
from logic.db import DB
from logic.jwt_auth import citizen_token_required, decode_citizen_user_id
from logic.politician_service import load_active_citizen, serialize_politician_row
from logic.politician_stripe import (
    _can_start_checkout,
    complete_politician_checkout_session,
    create_politician_checkout_session,
    normalize_payment_status,
    stripe_configured,
)
from logic.sql_errors import log_handler_error


def _load_owned_application(
    cursor,
    user_id: int,
    application_id: int | None = None,
) -> dict | None:
    if application_id is not None:
        cursor.execute(
            """
            SELECT *
            FROM politicianAccount
            WHERE politicianID = %(id)s AND linkedUserID = %(uid)s
            LIMIT 1
            """,
            {"id": int(application_id), "uid": int(user_id)},
        )
        return cursor.fetchone()

    cursor.execute(
        """
        SELECT *
        FROM politicianAccount
        WHERE linkedUserID = %(uid)s
        ORDER BY submittedAt DESC, politicianID DESC
        LIMIT 1
        """,
        {"uid": int(user_id)},
    )
    return cursor.fetchone()


def build_payment_status_payload(row: dict) -> dict:
    serialized = serialize_politician_row(row)
    payment_status = normalize_payment_status(row.get("paymentStatus"))
    application_status = serialized.get("status") or "payment_pending"
    paid = payment_status == "paid"
    can_pay, pay_message = _can_start_checkout(row)
    payment_required = not paid and application_status in (
        "payment_pending",
        "changes_requested",
        "registered",
    )
    return {
        "applicationSubmitted": True,
        "applicationId": int(row["politicianID"]),
        "paymentRequired": payment_required,
        "paymentStatus": payment_status,
        "applicationStatus": application_status,
        "canPay": can_pay,
        "amount": stripe_politician_fee_amount(),
        "currency": stripe_politician_fee_currency(),
        "paidAt": serialized.get("paidAt"),
        "message": None if can_pay or paid else pay_message,
    }


def build_no_application_payload() -> dict:
    return {
        "applicationSubmitted": False,
        "applicationId": None,
        "paymentRequired": False,
        "paymentStatus": "unpaid",
        "applicationStatus": None,
        "canPay": False,
        "amount": stripe_politician_fee_amount(),
        "currency": stripe_politician_fee_currency(),
        "paidAt": None,
        "message": "no politician application found",
    }


class CitizenPoliticianPaymentStatus(Resource):
    """GET /politician/payment/status — payment state for the logged-in citizen."""

    method_decorators = [citizen_token_required]

    def get(self):
        try:
            user_id = decode_citizen_user_id()
        except Exception:
            return {"error": "invalid token"}, 403

        application_id = request.args.get("applicationId")
        parsed_app_id = None
        if application_id not in (None, ""):
            try:
                parsed_app_id = int(application_id)
            except (TypeError, ValueError):
                return {"error": "invalid applicationId"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            if not load_active_citizen(cursor, user_id):
                return {"error": "account inactive"}, 403

            row = _load_owned_application(cursor, user_id, parsed_app_id)
            if not row:
                return jsonify(build_no_application_payload())
            return jsonify(build_payment_status_payload(row))
        except Exception as exc:
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500
        finally:
            conn.close()


class CitizenPoliticianPaymentCheckout(Resource):
    """POST /politician/payment/create-checkout-session — mobile Stripe Checkout."""

    method_decorators = [citizen_token_required]

    def post(self):
        try:
            user_id = decode_citizen_user_id()
        except Exception:
            return {"error": "invalid token"}, 403

        body = request.get_json(silent=True)
        if body is None:
            body = {}
        if not isinstance(body, dict):
            return {"error": "invalid JSON body"}, 400

        application_id = body.get("applicationId")
        parsed_app_id = None
        if application_id not in (None, ""):
            try:
                parsed_app_id = int(application_id)
            except (TypeError, ValueError):
                return {"error": "invalid applicationId"}, 400

        success_url = body.get("successUrl") or body.get("success_url")
        cancel_url = body.get("cancelUrl") or body.get("cancel_url")
        if success_url is not None and not isinstance(success_url, str):
            return {"error": "invalid successUrl"}, 400
        if cancel_url is not None and not isinstance(cancel_url, str):
            return {"error": "invalid cancelUrl"}, 400
        if (success_url and not cancel_url) or (cancel_url and not success_url):
            return {"error": "successUrl and cancelUrl must be provided together"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            if not load_active_citizen(cursor, user_id):
                return {"error": "account inactive"}, 403

            row = _load_owned_application(cursor, user_id, parsed_app_id)
            if not row:
                return {"error": "no politician application found"}, 404

            politician_id = int(row["politicianID"])
        except Exception as exc:
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500
        finally:
            conn.close()

        result = create_politician_checkout_session(
            politician_id,
            client="mobile",
            success_url=success_url,
            cancel_url=cancel_url,
        )
        if not result.get("ok"):
            err = result.get("error") or "checkout failed"
            if result.get("alreadyPaid"):
                return {"error": "already paid", "alreadyPaid": True}, 409
            if not stripe_configured():
                return {"error": err, "checkoutUrl": None}, 503
            return {"error": err, "checkoutUrl": None}, 400

        return jsonify(
            {
                "checkoutUrl": result.get("checkoutUrl"),
                "sessionId": result.get("sessionId"),
            }
        )


class CitizenPoliticianPaymentComplete(Resource):
    """POST /politician/payment/complete-session — confirm Stripe payment after mobile redirect."""

    method_decorators = [citizen_token_required]

    def post(self):
        try:
            user_id = decode_citizen_user_id()
        except Exception:
            return {"error": "invalid token"}, 403

        body = request.get_json(silent=True)
        if body is None:
            body = {}
        if not isinstance(body, dict):
            return {"error": "invalid JSON body"}, 400

        session_id = str(
            body.get("sessionId") or body.get("session_id") or ""
        ).strip()
        if not session_id:
            return {"error": "sessionId required"}, 400

        application_id = body.get("applicationId")
        parsed_app_id = None
        if application_id not in (None, ""):
            try:
                parsed_app_id = int(application_id)
            except (TypeError, ValueError):
                return {"error": "invalid applicationId"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            if not load_active_citizen(cursor, user_id):
                return {"error": "account inactive"}, 403

            row = _load_owned_application(cursor, user_id, parsed_app_id)
            if not row:
                return {"error": "no politician application found"}, 404

            politician_id = int(row["politicianID"])
        except Exception as exc:
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500
        finally:
            conn.close()

        result = complete_politician_checkout_session(politician_id, session_id)
        if not result.get("ok"):
            err = result.get("error") or "payment verification failed"
            return {"error": err}, 400

        return jsonify(
            {
                "ok": True,
                "status": result.get("status", "pending_verification"),
                "alreadyPaid": bool(result.get("alreadyPaid")),
            }
        )


def register_politician_payment_mobile_routes(api) -> None:
    api.add_resource(CitizenPoliticianPaymentStatus, "/politician/payment/status")
    api.add_resource(
        CitizenPoliticianPaymentCheckout,
        "/politician/payment/create-checkout-session",
    )
    api.add_resource(
        CitizenPoliticianPaymentComplete,
        "/politician/payment/complete-session",
    )
