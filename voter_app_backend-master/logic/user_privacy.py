"""GDPR privacy endpoints — consent, export, account deletion."""
from __future__ import annotations

from datetime import datetime

from flask import jsonify, make_response, request
from flask_bcrypt import Bcrypt
from flask_restful import Resource

from logic.db import DB
from logic.jwt_auth import decode_citizen_user_id, token_required
from logic.request_payload import merged_payload
from logic.sql_errors import log_handler_error

bcrypt = Bcrypt()


def _truthy(raw) -> bool:
    return str(raw or "").strip().lower() in ("1", "true", "yes", "on")


def parse_gdpr_consent(payload: dict, *, required: bool = True) -> tuple[dict | None, str | None]:
    privacy = _truthy(payload.get("privacyAccepted"))
    data_processing = _truthy(payload.get("dataProcessingConsent"))
    terms = _truthy(payload.get("termsAccepted"))
    notifications = _truthy(payload.get("notificationsConsent"))

    if required and (not privacy or not data_processing or not terms):
        return None, "consent required"

    return {
        "privacyAccepted": 1 if privacy else 0,
        "dataProcessingConsent": 1 if data_processing else 0,
        "termsAccepted": 1 if terms else 0,
        "notificationsConsent": 1 if notifications else 0,
    }, None


def _fetch_user(cursor, user_id: int) -> dict | None:
    cursor.execute(
        """
        SELECT userID, Uname, email, gender, cityID, provinceID, age,
               signupDate, privacyAccepted, dataProcessingConsent,
               termsAccepted, notificationsConsent, consentAt, optOutStats,
               accountDeletedAt
        FROM users WHERE userID = %(id)s
        """,
        {"id": user_id},
    )
    return cursor.fetchone()


class exportMyData(Resource):
    """POST /user/exportMyData — GDPR export for verified politicians only."""

    method_decorators = [token_required]

    def post(self):
        try:
            user_id = decode_citizen_user_id()
        except Exception:
            return {"error": "invalid token"}, 403

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            from logic.politician_export import (
                build_politician_export,
                export_error_if_not_politician,
                require_verified_politician_for_export,
            )

            politician_row = require_verified_politician_for_export(cursor, user_id)
            denied = export_error_if_not_politician(politician_row)
            if denied:
                conn.close()
                return denied

            export_payload = build_politician_export(cursor, user_id, politician_row)
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500

        conn.close()

        wants_pdf = (
            str(request.args.get("format") or "").strip().lower() == "pdf"
            or str(merged_payload().get("format") or "").strip().lower() == "pdf"
        )
        if wants_pdf:
            from logic.politician_export_pdf import render_politician_export_pdf

            pdf_bytes = render_politician_export_pdf(export_payload)
            response = make_response(pdf_bytes)
            response.headers["Content-Type"] = "application/pdf"
            response.headers["Content-Disposition"] = (
                'attachment; filename="agorapp-politician-export.pdf"'
            )
            return response

        return jsonify(export_payload)


class deleteAccount(Resource):
    """POST /user/deleteAccount — GDPR Art. 17 erasure (password confirmation)."""

    method_decorators = [token_required]

    def post(self):
        try:
            user_id = decode_citizen_user_id()
        except Exception:
            return {"error": "invalid token"}, 403

        password = (merged_payload().get("pass") or merged_payload().get("password") or "").strip()
        if not password:
            return {"error": "password required"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                "SELECT userID, passwordHash, authProvider, accountDeletedAt FROM users WHERE userID = %(id)s",
                {"id": user_id},
            )
            row = cursor.fetchone()
            if not row or row.get("accountDeletedAt"):
                conn.close()
                return {"error": "account not found"}, 404

            provider = (row.get("authProvider") or "local").lower()
            if provider == "local":
                pw_hash = row.get("passwordHash") or ""
                if not bcrypt.check_password_hash(pw_hash, password):
                    conn.close()
                    return {"error": "invalid password"}, 401

            cursor.execute("DELETE FROM userDeviceToken WHERE userID = %(id)s", {"id": user_id})
            cursor.execute("DELETE FROM userNotificationPreference WHERE userID = %(id)s", {"id": user_id})
            cursor.execute("DELETE FROM users WHERE userID = %(id)s", {"id": user_id})
            conn.commit()
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500

        conn.close()
        return {"message": "account deleted"}, 200


class updatePrivacyPreferences(Resource):
    """POST /user/updatePrivacyPreferences — notification consent + stats opt-out."""

    method_decorators = [token_required]

    def post(self):
        try:
            user_id = decode_citizen_user_id()
        except Exception:
            return {"error": "invalid token"}, 403

        p = merged_payload()
        updates: dict = {}
        params: dict = {"id": user_id}

        if "notificationsConsent" in p:
            updates["notificationsConsent"] = 1 if _truthy(p.get("notificationsConsent")) else 0
        if "optOutStats" in p:
            updates["optOutStats"] = 1 if _truthy(p.get("optOutStats")) else 0

        if not updates:
            return {"error": "no preferences to update"}, 400

        set_clause = ", ".join(f"{col} = %({col})s" for col in updates)
        params.update(updates)

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                f"UPDATE users SET {set_clause} WHERE userID = %(id)s AND accountDeletedAt IS NULL",
                params,
            )
            conn.commit()
            profile = _fetch_user(cursor, user_id)
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500

        conn.close()
        if not profile:
            return {"error": "account not found"}, 404
        return jsonify(
            {
                "notificationsConsent": bool(profile.get("notificationsConsent")),
                "optOutStats": bool(profile.get("optOutStats")),
            }
        )


def register_user_privacy_routes(api) -> None:
    api.add_resource(exportMyData, "/user/exportMyData")
    api.add_resource(deleteAccount, "/user/deleteAccount")
    api.add_resource(updatePrivacyPreferences, "/user/updatePrivacyPreferences")
