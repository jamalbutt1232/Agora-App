"""Politician self-service API — separate from citizen `/auth/*`."""
from __future__ import annotations

import logging
from datetime import datetime

import jwt
from flask import jsonify, request
from flask_restful import Resource

from logic.app_config import jwt_secret
from logic.db import DB
from logic.jwt_auth import (
    citizen_token_required,
    politician_token_required,
)
from logic.politician_application_guard import (
    clear_rejected_politician_email,
    validate_politician_application_submission,
)
from logic.politician_email import validate_politician_email
from logic.politician_service import (
    VALID_TERRITORY_TYPES,
    politician_session_payload,
    record_status_history,
    resolve_territory_city_id,
    resolve_linked_citizen_user_id_from_request,
    serialize_politician_row,
    validate_politician_signup_email,
)
from logic.r2_uploads import request_public_api_base_url
from logic.login_security import (
    check_bcrypt_password,
    invalid_credentials_response,
    run_dummy_password_check,
)
from logic.sql_errors import log_handler_error
from logic.user_profile import _picture_url_from_payload

try:
    import bcrypt as _bcrypt
except ImportError as exc:  # pragma: no cover
    raise RuntimeError("bcrypt is required for politician authentication") from exc

logger = logging.getLogger(__name__)

def _hash_password(password: str) -> str:
    return _bcrypt.hashpw(password.encode("utf-8"), _bcrypt.gensalt()).decode("utf-8")


def _check_password(stored: str, password: str) -> bool:
    return check_bcrypt_password(stored, password)


def _json_body() -> dict:
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def _encode_politician_token(politician_id: int) -> str:
    token = jwt.encode(
        {"politicianID": politician_id, "politicianToken": True},
        jwt_secret(),
        algorithm="HS256",
    )
    return token if isinstance(token, str) else token.decode("utf-8")


def _load_politician_by_id(cursor, politician_id: int) -> dict | None:
    cursor.execute(
        "SELECT * FROM politicianAccount WHERE politicianID = %(id)s",
        {"id": politician_id},
    )
    return cursor.fetchone()


class PoliticianSignup(Resource):
    """POST /politician/signup — JSON body."""

    def post(self):
        body = _json_body()
        full_name = (body.get("fullName") or "").strip()
        email = (body.get("email") or "").strip().lower()
        password = body.get("password") or ""
        role = (body.get("role") or "").strip()
        organization = (body.get("organization") or "").strip()
        territory_type = (body.get("territoryType") or "").strip().lower()
        territory_label = (body.get("territoryLabel") or "").strip()
        official_source = (body.get("officialSourceUrl") or "").strip() or None
        picture_raw = (body.get("pictureUrl") or body.get("picture") or "").strip() or None

        missing = [
            name
            for name, val in (
                ("fullName", full_name),
                ("email", email),
                ("password", password),
                ("role", role),
                ("organization", organization),
                ("territoryType", territory_type),
                ("territoryLabel", territory_label),
            )
            if not val
        ]
        if missing:
            return {"error": f"missing fields: {', '.join(missing)}"}, 400

        if territory_type not in VALID_TERRITORY_TYPES:
            return {"error": "invalid territoryType"}, 400

        if len(password) < 8:
            return {"error": "password must be at least 8 characters"}, 400

        ok, email_err = validate_politician_email(email)
        if not ok:
            return {"error": email_err or "invalid email"}, 400

        picture_url = None
        if picture_raw:
            api_base = request_public_api_base_url()
            stored, pic_err = _picture_url_from_payload(
                picture_raw,
                api_base_override=api_base or None,
            )
            if pic_err:
                return pic_err
            picture_url = stored

        linked_user_id = resolve_linked_citizen_user_id_from_request()

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            ok, app_err = validate_politician_application_submission(cursor, linked_user_id)
            if not ok:
                return {"error": app_err or "application already submitted"}, 409

            ok, email_err = validate_politician_signup_email(
                cursor, email, linked_user_id
            )
            if not ok:
                return {"error": email_err or "email already registered"}, 409

            clear_rejected_politician_email(cursor, email)

            city_id = resolve_territory_city_id(cursor, territory_type, territory_label)
            password_hash = _hash_password(password)
            now = datetime.utcnow()

            cursor.execute(
                """
                INSERT INTO politicianAccount (
                    fullName, email, passwordHash, role, organization,
                    territoryType, territoryLabel, territoryCityID, officialSourceUrl,
                    picture, linkedUserID, accountStatus, paymentStatus, submittedAt
                ) VALUES (
                    %(fullName)s, %(email)s, %(passwordHash)s, %(role)s, %(organization)s,
                    %(territoryType)s, %(territoryLabel)s, %(cityID)s, %(officialSourceUrl)s,
                    %(picture)s, %(linkedUserID)s, 'payment_pending', 'unpaid', %(submittedAt)s
                )
                """,
                {
                    "fullName": full_name,
                    "email": email,
                    "passwordHash": password_hash,
                    "role": role,
                    "organization": organization,
                    "territoryType": territory_type,
                    "territoryLabel": territory_label,
                    "cityID": city_id,
                    "officialSourceUrl": official_source,
                    "picture": picture_url,
                    "linkedUserID": linked_user_id,
                    "submittedAt": now,
                },
            )
            politician_id = int(cursor.lastrowid)
            record_status_history(
                cursor,
                politician_id=politician_id,
                status="payment_pending",
                note="Registration submitted",
            )
            conn.commit()
        except Exception as exc:
            conn.rollback()
            if isinstance(exc, Exception) and exc.__class__.__module__.startswith("mysql"):
                logger.error(
                    "Politician signup database error errno=%s: %s",
                    getattr(exc, "errno", None),
                    exc,
                )
            logger.exception("Politician signup failed")
            log_handler_error(exc)
            return {"error": "registration failed"}, 500
        finally:
            conn.close()

        return jsonify(
            {
                "message": "Politician account created. Complete payment to continue.",
                "applicationId": politician_id,
            }
        )


class PoliticianLogin(Resource):
    """POST /politician/login — form fields email + pass."""

    def post(self):
        from logic.request_payload import merged_payload

        try:
            email = (merged_payload().get("email") or "").strip().lower()
            password = merged_payload().get("pass") or merged_payload().get("password") or ""
        except Exception as exc:
            log_handler_error(exc)
            return {"error": "incorrect post variables"}, 400

        if not email or not password:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                "SELECT * FROM politicianAccount WHERE LOWER(email) = LOWER(%(email)s)",
                {"email": email},
            )
            row = cursor.fetchone()
        except Exception as exc:
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500
        finally:
            conn.close()

        if not row:
            logger.warning("Politician login failed: unknown email")
            run_dummy_password_check(
                lambda h, p: _check_password(h, p),
                password,
            )
            return invalid_credentials_response()

        stored = (row.get("passwordHash") or "").strip()
        if not _check_password(stored, password):
            logger.warning(
                "Politician login failed: wrong password for politicianID=%s",
                row.get("politicianID"),
            )
            return invalid_credentials_response()

        token = _encode_politician_token(int(row["politicianID"]))
        payload = politician_session_payload(row, token)
        return jsonify(payload)


class PoliticianMe(Resource):
    """GET /politician/me — Bearer politician token."""

    method_decorators = [politician_token_required]

    def get(self):
        from logic.jwt_auth import decode_politician_id

        politician_id = decode_politician_id()
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row = _load_politician_by_id(cursor, politician_id)
        finally:
            conn.close()
        if not row:
            return {"error": "account not found"}, 404
        token = request.headers.get("Authorization", "").split(" ")[-1]
        return jsonify(politician_session_payload(row, token))


class PoliticianStatus(Resource):
    """GET /politician/status — application + SLA details."""

    method_decorators = [politician_token_required]

    def get(self):
        from logic.jwt_auth import decode_politician_id

        politician_id = decode_politician_id()
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row = _load_politician_by_id(cursor, politician_id)
            if not row:
                return {"error": "account not found"}, 404
            detail = serialize_politician_row(row)
            detail["history"] = fetch_status_history_safe(cursor, politician_id)
            return jsonify(detail)
        finally:
            conn.close()


def fetch_status_history_safe(cursor, politician_id: int) -> list:
    from logic.politician_service import fetch_status_history

    return fetch_status_history(cursor, politician_id)


class PoliticianPaymentCheckout(Resource):
    """POST /politician/payment/checkout — Stripe Hosted Checkout for participation fee."""

    method_decorators = [politician_token_required]

    def post(self):
        from logic.jwt_auth import decode_politician_id
        from logic.politician_stripe import (
            create_politician_checkout_session,
            stripe_configured,
        )

        politician_id = decode_politician_id()
        result = create_politician_checkout_session(politician_id)
        if not result.get("ok"):
            err = result.get("error") or "checkout failed"
            if not stripe_configured():
                return {"error": err, "checkoutUrl": None}, 503
            return {"error": err, "checkoutUrl": None}, 400
        return jsonify(
            {
                "checkoutUrl": result.get("checkoutUrl"),
                "sessionId": result.get("sessionId"),
            }
        )


class CitizenPoliticianApplications(Resource):
    """GET /user/politician-applications — applications linked to the logged-in citizen."""

    method_decorators = [citizen_token_required]

    def get(self):
        from logic.jwt_auth import decode_citizen_user_id

        user_id = decode_citizen_user_id()
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                SELECT * FROM politicianAccount
                WHERE linkedUserID = %(uid)s
                ORDER BY submittedAt DESC, politicianID DESC
                """,
                {"uid": user_id},
            )
            rows = cursor.fetchall() or []
        except Exception as exc:
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500
        finally:
            conn.close()

        payload = []
        for row in rows:
            item = serialize_politician_row(row)
            item.pop("internalNotes", None)
            payload.append(item)
        return jsonify(payload)


class PoliticianPaymentComplete(Resource):
    """GET /politician/payment/complete?session_id=cs_... — confirm payment after redirect."""

    method_decorators = [politician_token_required]

    def get(self):
        from logic.jwt_auth import decode_politician_id
        from logic.politician_stripe import complete_politician_checkout_session

        session_id = (request.args.get("session_id") or "").strip()
        if not session_id:
            return {"error": "session_id required"}, 400

        politician_id = decode_politician_id()
        result = complete_politician_checkout_session(politician_id, session_id)
        if not result.get("ok"):
            return {"error": result.get("error") or "payment verification failed"}, 400
        return jsonify({"ok": True, "status": result.get("status", "pending_verification")})


def register_politician_routes(api) -> None:
    api.add_resource(CitizenPoliticianApplications, "/user/politician-applications")
    api.add_resource(PoliticianSignup, "/politician/signup")
    api.add_resource(PoliticianLogin, "/politician/login")
    api.add_resource(PoliticianMe, "/politician/me")
    api.add_resource(PoliticianStatus, "/politician/status")
    api.add_resource(PoliticianPaymentCheckout, "/politician/payment/checkout")
    api.add_resource(PoliticianPaymentComplete, "/politician/payment/complete")
