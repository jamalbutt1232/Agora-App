"""Push notifications — device tokens, preferences, delivery helpers."""
from __future__ import annotations

import json
import logging
import os
from datetime import datetime

from flask import jsonify, request
from flask_restful import Resource

from logic.db import DB
from logic.expo_push import (
    is_valid_expo_push_token,
    purge_invalid_push_tokens,
    send_expo_push,
)
from logic.jwt_auth import decode_citizen_user_id, token_required
from logic.request_payload import merged_payload
from logic.sql_errors import log_handler_error

logger = logging.getLogger(__name__)


def _truthy(raw) -> bool:
    return str(raw or "").strip().lower() in ("1", "true", "yes", "on")


def _deliver_push(
    cursor,
    *,
    user_ids_and_tokens: list[dict],
    kind: str,
    title: str,
    body: str,
    payload: dict | None = None,
) -> dict:
    tokens = [r["expoPushToken"] for r in user_ids_and_tokens if r.get("expoPushToken")]
    result = send_expo_push(tokens, title=title, body=body, data=payload)
    invalid = result.get("invalidTokens") or []
    if invalid:
        purge_invalid_push_tokens(cursor, invalid)
    for row in user_ids_and_tokens:
        _log_notification(
            cursor,
            user_id=row.get("userID"),
            kind=kind,
            title=title,
            body=body,
            payload=payload,
        )
    return result


def _ensure_notification_prefs(cursor, user_id: int) -> None:
    cursor.execute(
        """
        INSERT IGNORE INTO userNotificationPreference (userID)
        VALUES (%(uid)s)
        """,
        {"uid": user_id},
    )


def _log_notification(
    cursor,
    *,
    user_id: int | None,
    kind: str,
    title: str,
    body: str,
    payload: dict | None = None,
) -> None:
    try:
        cursor.execute(
            """
            INSERT INTO notificationLog (userID, channel, kind, title, body, payload)
            VALUES (%(uid)s, 'push', %(kind)s, %(title)s, %(body)s, %(payload)s)
            """,
            {
                "uid": user_id,
                "kind": kind,
                "title": title[:200],
                "body": body[:500],
                "payload": json.dumps(payload or {}),
            },
        )
    except Exception as exc:
        logger.debug("notificationLog insert skipped: %s", exc)


def notify_consultation_published(cursor, ballot_id: int, title: str, city_ids: list[int]) -> dict:
    """Push users in target cities who opted in to consultation alerts."""
    if not city_ids:
        return {"sent": 0}

    placeholders = ",".join(["%s"] * len(city_ids))
    cursor.execute(
        f"""
        SELECT DISTINCT u.userID, dt.expoPushToken
        FROM users u
        JOIN userNotificationPreference np ON np.userID = u.userID
        JOIN userDeviceToken dt ON dt.userID = u.userID
        WHERE u.cityID IN ({placeholders})
          AND u.accountDeletedAt IS NULL
          AND u.notificationsConsent = 1
          AND np.pushEnabled = 1
          AND np.consultationAlerts = 1
        """,
        tuple(city_ids),
    )
    rows = cursor.fetchall() or []
    push_title = "New municipal consultation"
    push_body = (title or "A new consultation is open in your area.")[:500]
    result = _deliver_push(
        cursor,
        user_ids_and_tokens=rows,
        kind="consultation_published",
        title=push_title,
        body=push_body,
        payload={"kind": "consultation", "ballotID": ballot_id},
    )
    return result


def send_vote_renewal_reminders(cursor) -> dict:
    """Notify users whose politician votes expire within 7 days."""
    cursor.execute(
        """
        SELECT DISTINCT u.userID, dt.expoPushToken
        FROM publicFigureVotes pfv
        JOIN users u ON u.userID = pfv.userID
        JOIN userNotificationPreference np ON np.userID = u.userID
        JOIN userDeviceToken dt ON dt.userID = u.userID
        WHERE pfv.voteTime <= DATE_SUB(NOW(), INTERVAL 23 DAY)
          AND pfv.voteTime > DATE_SUB(NOW(), INTERVAL 30 DAY)
          AND u.accountDeletedAt IS NULL
          AND u.notificationsConsent = 1
          AND np.pushEnabled = 1
          AND np.voteRenewalReminders = 1
        """
    )
    rows = cursor.fetchall() or []
    push_title = "Renew your vote"
    push_body = (
        "Your weekly politician vote is about to expire. "
        "Open Agora to renew it."
    )
    result = _deliver_push(
        cursor,
        user_ids_and_tokens=rows,
        kind="vote_renewal_reminder",
        title=push_title,
        body=push_body,
        payload={"kind": "vote_renewal"},
    )
    return {"users": len(rows), **result}


class registerPushToken(Resource):
    """POST /user/registerPushToken"""

    method_decorators = [token_required]

    def post(self):
        try:
            user_id = decode_citizen_user_id()
        except Exception:
            return {"error": "invalid token"}, 403

        token = (merged_payload().get("expoPushToken") or merged_payload().get("pushToken") or "").strip()
        platform = (merged_payload().get("platform") or "unknown").strip()[:16]
        if not token or not is_valid_expo_push_token(token):
            return {"error": "invalid push token"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                "SELECT accountDeletedAt FROM users WHERE userID = %(uid)s",
                {"uid": user_id},
            )
            user_row = cursor.fetchone()
            if not user_row or user_row.get("accountDeletedAt"):
                conn.close()
                return {"error": "account not found"}, 404

            cursor.execute(
                """
                INSERT INTO userDeviceToken (userID, platform, expoPushToken)
                VALUES (%(uid)s, %(platform)s, %(token)s)
                ON DUPLICATE KEY UPDATE platform = VALUES(platform), updatedAt = CURRENT_TIMESTAMP
                """,
                {"uid": user_id, "platform": platform, "token": token},
            )
            _ensure_notification_prefs(cursor, user_id)
            conn.commit()
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500

        conn.close()
        return {"message": "token registered"}, 200


class notificationPreferences(Resource):
    """POST /user/notificationPreferences — get or update push settings."""

    method_decorators = [token_required]

    def post(self):
        try:
            user_id = decode_citizen_user_id()
        except Exception:
            return {"error": "invalid token"}, 403

        p = merged_payload()
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            _ensure_notification_prefs(cursor, user_id)

            pref_keys = (
                "pushEnabled",
                "consultationAlerts",
                "voteRenewalReminders",
                "resultsAlerts",
            )
            updates = {}
            for key in pref_keys:
                if key in p:
                    updates[key] = 1 if _truthy(p.get(key)) else 0

            if updates:
                set_clause = ", ".join(f"{k} = %({k})s" for k in updates)
                params = {"uid": user_id, **updates}
                cursor.execute(
                    f"UPDATE userNotificationPreference SET {set_clause} WHERE userID = %(uid)s",
                    params,
                )
                conn.commit()

            cursor.execute(
                "SELECT * FROM userNotificationPreference WHERE userID = %(uid)s",
                {"uid": user_id},
            )
            prefs = cursor.fetchone() or {}
            cursor.execute(
                "SELECT notificationsConsent FROM users WHERE userID = %(uid)s",
                {"uid": user_id},
            )
            user_row = cursor.fetchone() or {}
            user_consent = user_row.get("notificationsConsent", 0)
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500

        conn.close()
        return jsonify(
            {
                "pushEnabled": bool(prefs.get("pushEnabled", 1)),
                "consultationAlerts": bool(prefs.get("consultationAlerts", 1)),
                "voteRenewalReminders": bool(prefs.get("voteRenewalReminders", 1)),
                "resultsAlerts": bool(prefs.get("resultsAlerts", 1)),
                "notificationsConsent": bool(user_consent),
            }
        )


class expiringVotes(Resource):
    """POST /user/expiringVotes — politician votes nearing weekly renewal."""

    method_decorators = [token_required]

    def post(self):
        try:
            user_id = decode_citizen_user_id()
        except Exception:
            return {"error": "invalid token"}, 403

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                SELECT pf.figureID, pf.PFname, pf.picture, pfv.voteTime,
                       DATE_ADD(pfv.voteTime, INTERVAL 30 DAY) AS renewBy
                FROM publicFigureVotes pfv
                JOIN publicFigure pf ON pf.figureID = pfv.figureID
                WHERE pfv.userID = %(uid)s
                  AND pfv.voteTime <= DATE_SUB(NOW(), INTERVAL 23 DAY)
                  AND pfv.voteTime > DATE_SUB(NOW(), INTERVAL 30 DAY)
                ORDER BY pfv.voteTime ASC
                """,
                {"uid": user_id},
            )
            rows = cursor.fetchall() or []
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500

        conn.close()
        out = []
        for row in rows:
            item = dict(row)
            for k, v in item.items():
                if isinstance(v, datetime):
                    item[k] = v.isoformat()
            out.append(item)
        return jsonify(out)


class cronVoteRenewalReminders(Resource):
    """POST /internal/cron/vote-renewal-reminders — protected by CRON_SECRET."""

    def post(self):
        secret = os.environ.get("CRON_SECRET", "").strip()
        if not secret:
            return {"error": "cron not configured"}, 503
        auth = request.headers.get("Authorization", "")
        if auth != f"Bearer {secret}":
            return {"error": "unauthorized"}, 401

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            result = send_vote_renewal_reminders(cursor)
            conn.commit()
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500
        conn.close()
        return jsonify(result)


def register_notification_routes(api) -> None:
    api.add_resource(registerPushToken, "/user/registerPushToken")
    api.add_resource(notificationPreferences, "/user/notificationPreferences")
    api.add_resource(expiringVotes, "/user/expiringVotes")
    api.add_resource(cronVoteRenewalReminders, "/internal/cron/vote-renewal-reminders")
