"""Admin politician verification workflow — Milestone 4."""
from __future__ import annotations

from datetime import datetime

from flask import jsonify, request
from flask_restful import Resource

from logic.db import DB
from logic.jwt_auth import admin_token_required, decode_admin_id
from logic.politician_service import (
    add_working_days,
    fetch_status_history,
    link_politician_account_to_citizen_by_email,
    record_status_history,
    serialize_politician_row,
)
from logic.request_payload import merged_payload
from logic.sql_errors import log_handler_error


def _load_application(cursor, application_id: int) -> dict | None:
    cursor.execute(
        "SELECT * FROM politicianAccount WHERE politicianID = %(id)s",
        {"id": application_id},
    )
    return cursor.fetchone()


def _application_detail(cursor, application_id: int) -> dict | None:
    row = _load_application(cursor, application_id)
    if not row:
        return None
    detail = serialize_politician_row(row)
    detail["history"] = fetch_status_history(cursor, application_id)
    return detail


def _notes_from_request() -> str:
    body = request.get_json(silent=True) if request.is_json else None
    if isinstance(body, dict) and body.get("internalNotes") is not None:
        return str(body.get("internalNotes") or "")
    try:
        return str(merged_payload().get("internalNotes") or "")
    except Exception:
        return ""


class AdminPoliticianApplicationsList(Resource):
    """GET /admin/politician-applications"""

    method_decorators = [admin_token_required]

    def get(self):
        status_filter = (request.args.get("status") or "").strip()
        payment_filter = (request.args.get("paymentStatus") or "").strip().lower()
        search = (request.args.get("search") or "").strip().lower()

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        query = "SELECT * FROM politicianAccount WHERE 1=1"
        params: dict = {}
        if status_filter and status_filter != "all":
            query += " AND accountStatus = %(status)s"
            params["status"] = status_filter
        if payment_filter in ("paid", "unpaid", "failed"):
            query += " AND paymentStatus = %(paymentStatus)s"
            params["paymentStatus"] = payment_filter
        if search:
            query += (
                " AND (LOWER(fullName) LIKE %(q)s OR LOWER(email) LIKE %(q)s"
                " OR LOWER(organization) LIKE %(q)s)"
            )
            params["q"] = f"%{search}%"
        query += " ORDER BY submittedAt DESC, politicianID DESC"

        try:
            cursor.execute(query, params)
            rows = cursor.fetchall() or []
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500

        conn.close()
        return jsonify([serialize_politician_row(row) for row in rows])


class AdminPoliticianApplicationDetail(Resource):
    """GET /admin/politician-applications/<id>"""

    method_decorators = [admin_token_required]

    def get(self, application_id: int):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        detail = _application_detail(cursor, int(application_id))
        conn.close()
        if not detail:
            return {"error": "application not found"}, 404
        return jsonify(detail)


class _AdminDecisionBase(Resource):
    action: str = ""
    target_status: str = ""

    method_decorators = [admin_token_required]

    def post(self, application_id: int):
        admin_id = decode_admin_id()
        notes = _notes_from_request()
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        row = _load_application(cursor, int(application_id))
        if not row:
            conn.close()
            return {"error": "application not found"}, 404

        try:
            self._apply(cursor, row, admin_id, notes)
            conn.commit()
        except ValueError as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": str(exc)}, 400
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "decision failed"}, 500

        detail = _application_detail(cursor, int(application_id))
        conn.close()
        return jsonify(detail)

    def _apply(self, cursor, row: dict, admin_id: int | None, notes: str) -> None:
        raise NotImplementedError


class AdminApproveApplication(_AdminDecisionBase):
    action = "approve"
    target_status = "verified"

    def _apply(self, cursor, row: dict, admin_id: int | None, notes: str) -> None:
        pid = int(row["politicianID"])
        current = row.get("accountStatus")
        if current not in ("pending_verification", "payment_received", "changes_requested"):
            raise ValueError("application is not ready for approval")

        figure_id = row.get("figureID")
        city_id = row.get("territoryCityID")
        now = datetime.utcnow()
        picture = (row.get("picture") or "").strip() or None

        if not row.get("linkedUserID"):
            link_politician_account_to_citizen_by_email(
                cursor, pid, str(row.get("email") or "")
            )
            refreshed = _load_application(cursor, pid)
            if refreshed:
                row = refreshed

        if figure_id:
            cursor.execute(
                """
                UPDATE publicFigure SET
                    PFname = %(name)s,
                    designation = %(role)s,
                    organization = %(org)s,
                    territoryType = %(tt)s,
                    territoryLabel = %(tl)s,
                    cityID = COALESCE(%(city)s, cityID),
                    picture = COALESCE(%(picture)s, picture),
                    isVerified = 1,
                    politicianID = %(pid)s
                WHERE figureID = %(fid)s
                """,
                {
                    "name": row.get("fullName"),
                    "role": row.get("role"),
                    "org": row.get("organization"),
                    "tt": row.get("territoryType"),
                    "tl": row.get("territoryLabel"),
                    "city": city_id,
                    "picture": picture,
                    "pid": pid,
                    "fid": figure_id,
                },
            )
        else:
            cursor.execute(
                """
                INSERT INTO publicFigure (
                    PFname, picture, designation, organization, territoryType, territoryLabel,
                    cityID, isVerified, politicianID
                ) VALUES (
                    %(name)s, %(picture)s, %(role)s, %(org)s, %(tt)s, %(tl)s, %(city)s, 1, %(pid)s
                )
                """,
                {
                    "name": row.get("fullName"),
                    "picture": picture,
                    "role": row.get("role"),
                    "org": row.get("organization"),
                    "tt": row.get("territoryType"),
                    "tl": row.get("territoryLabel"),
                    "city": city_id,
                    "pid": pid,
                },
            )
            figure_id = int(cursor.lastrowid)

        cursor.execute(
            """
            UPDATE politicianAccount SET
                accountStatus = 'verified',
                figureID = %(fid)s,
                decisionAt = %(now)s,
                decidedByAdminID = %(admin)s,
                internalNotes = %(notes)s
            WHERE politicianID = %(pid)s
            """,
            {
                "fid": figure_id,
                "now": now,
                "admin": admin_id,
                "notes": notes or row.get("internalNotes"),
                "pid": pid,
            },
        )
        record_status_history(
            cursor,
            politician_id=pid,
            status="verified",
            note=notes or "Approved by admin",
            admin_id=admin_id,
        )


class AdminRejectApplication(_AdminDecisionBase):
    action = "reject"
    target_status = "rejected"

    def _apply(self, cursor, row: dict, admin_id: int | None, notes: str) -> None:
        pid = int(row["politicianID"])
        if row.get("accountStatus") == "verified":
            raise ValueError("verified applications cannot be rejected")

        now = datetime.utcnow()
        cursor.execute(
            """
            UPDATE politicianAccount SET
                accountStatus = 'rejected',
                decisionAt = %(now)s,
                decidedByAdminID = %(admin)s,
                internalNotes = %(notes)s
            WHERE politicianID = %(pid)s
            """,
            {"now": now, "admin": admin_id, "notes": notes, "pid": pid},
        )
        if row.get("figureID"):
            cursor.execute(
                "UPDATE publicFigure SET isVerified = 0 WHERE figureID = %(fid)s",
                {"fid": row["figureID"]},
            )
        record_status_history(
            cursor,
            politician_id=pid,
            status="rejected",
            note=notes or "Rejected by admin",
            admin_id=admin_id,
        )


class AdminRequestChangesApplication(_AdminDecisionBase):
    action = "request_changes"
    target_status = "changes_requested"

    def _apply(self, cursor, row: dict, admin_id: int | None, notes: str) -> None:
        pid = int(row["politicianID"])
        if row.get("accountStatus") == "verified":
            raise ValueError("verified applications cannot be sent back for changes")

        now = datetime.utcnow()
        cursor.execute(
            """
            UPDATE politicianAccount SET
                accountStatus = 'changes_requested',
                decisionAt = %(now)s,
                decidedByAdminID = %(admin)s,
                internalNotes = %(notes)s
            WHERE politicianID = %(pid)s
            """,
            {"now": now, "admin": admin_id, "notes": notes, "pid": pid},
        )
        if row.get("figureID"):
            cursor.execute(
                "UPDATE publicFigure SET isVerified = 0 WHERE figureID = %(fid)s",
                {"fid": row["figureID"]},
            )
        record_status_history(
            cursor,
            politician_id=pid,
            status="changes_requested",
            note=notes or "Changes requested by admin",
            admin_id=admin_id,
        )


class AdminMarkPaidApplication(Resource):
    """
    POST /admin/politician-applications/<id>/mark-paid
    Dev/testing only until Stripe webhook marks payment_received.
    TODO(Stripe): remove or restrict in production once Checkout + webhook ship.
    """

    method_decorators = [admin_token_required]

    def post(self, application_id: int):
        from logic.app_config import allow_admin_mark_paid

        if not allow_admin_mark_paid():
            return {
                "error": "manual mark-paid is disabled in this environment",
            }, 403

        admin_id = decode_admin_id()
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        row = _load_application(cursor, int(application_id))
        if not row:
            conn.close()
            return {"error": "application not found"}, 404

        if row.get("accountStatus") not in ("payment_pending", "registered", "changes_requested"):
            conn.close()
            return {"error": "application is not awaiting payment"}, 400

        now = datetime.utcnow()
        sla_due = add_working_days(now, 5)
        pid = int(row["politicianID"])

        try:
            cursor.execute(
                """
                UPDATE politicianAccount SET
                    paymentStatus = 'paid',
                    accountStatus = 'pending_verification',
                    slaDueAt = %(sla)s,
                    decisionAt = NULL,
                    decidedByAdminID = NULL
                WHERE politicianID = %(pid)s
                """,
                {"sla": sla_due, "pid": pid},
            )
            record_status_history(
                cursor,
                politician_id=pid,
                status="pending_verification",
                note="Payment marked paid (manual/dev — TODO replace with Stripe webhook)",
                admin_id=admin_id,
            )
            conn.commit()
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "mark paid failed"}, 500

        detail = _application_detail(cursor, pid)
        conn.close()
        return jsonify(detail)


def register_politician_admin_routes(api) -> None:
    api.add_resource(AdminPoliticianApplicationsList, "/admin/politician-applications")
    api.add_resource(
        AdminPoliticianApplicationDetail,
        "/admin/politician-applications/<int:application_id>",
    )
    api.add_resource(
        AdminApproveApplication,
        "/admin/politician-applications/<int:application_id>/approve",
    )
    api.add_resource(
        AdminRejectApplication,
        "/admin/politician-applications/<int:application_id>/reject",
    )
    api.add_resource(
        AdminRequestChangesApplication,
        "/admin/politician-applications/<int:application_id>/request-changes",
    )
    api.add_resource(
        AdminMarkPaidApplication,
        "/admin/politician-applications/<int:application_id>/mark-paid",
    )
