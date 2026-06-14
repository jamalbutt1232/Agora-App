"""Shared admin editorial helpers for consultation and poll ballot requests."""
from __future__ import annotations

from datetime import datetime

from flask import jsonify, request
from flask_restful import Resource

from logic.db import DB
from logic.jwt_auth import admin_token_required, decode_admin_id
from logic.notifications import notify_consultation_published
from logic.request_payload import merged_payload
from logic.sql_errors import log_handler_error

POLITICIAN_JOIN = """
    LEFT JOIN politicianAccount pa ON pa.politicianID = b.submittedByPoliticianID
"""

POLITICIAN_SELECT = """
    pa.politicianID AS submitterPoliticianId,
    pa.fullName AS submitterFullName,
    pa.email AS submitterEmail,
    pa.role AS submitterRole,
    pa.organization AS submitterOrganization,
    pa.territoryType AS submitterTerritoryType,
    pa.territoryLabel AS submitterTerritoryLabel
"""


def _notes_from_request() -> str:
    body = request.get_json(silent=True) if request.is_json else None
    if isinstance(body, dict) and body.get("internalNotes") is not None:
        return str(body.get("internalNotes") or "")
    try:
        return str(merged_payload().get("internalNotes") or "")
    except Exception:
        return ""


def _reason_from_request() -> str:
    body = request.get_json(silent=True) if request.is_json else None
    if isinstance(body, dict) and body.get("rejectionReason") is not None:
        return str(body.get("rejectionReason") or "")
    try:
        return str(merged_payload().get("rejectionReason") or "")
    except Exception:
        return ""


def _politician_block(row: dict) -> dict | None:
    pid = row.get("submitterPoliticianId") or row.get("submittedByPoliticianID")
    if not pid:
        return None
    return {
        "id": int(pid),
        "fullName": row.get("submitterFullName") or "",
        "email": row.get("submitterEmail") or "",
        "role": row.get("submitterRole") or "",
        "organization": row.get("submitterOrganization") or "",
        "territoryType": row.get("submitterTerritoryType") or "",
        "territoryLabel": row.get("submitterTerritoryLabel") or "",
    }


def _record_history(cursor, ballot_id: int, status: str, note: str, admin_id: int | None) -> None:
    cursor.execute(
        """
        INSERT INTO consultationStatusHistory (ballotID, status, note, changedByAdminID)
        VALUES (%(bid)s, %(status)s, %(note)s, %(admin)s)
        """,
        {"bid": ballot_id, "status": status, "note": note or None, "admin": admin_id},
    )


def serialize_ballot_request(row: dict, cities: list[int] | None = None) -> dict:
    is_poll = (row.get("ballotKind") or "").upper() == "SURVEY"
    return {
        "id": row["ballotID"],
        "title": row.get("titleText") or "",
        "subtitle": (row.get("subtitleText") or "") if is_poll else None,
        "details": row.get("details") or "",
        "endDate": str(row.get("endDate") or ""),
        "startDate": str(row.get("startDate") or "") if row.get("startDate") else None,
        "resultsPublic": bool(row.get("resultsPublic")),
        "seeResultsBeforeVoting": bool(row.get("seeResultsBeforeVoting")),
        "isActive": bool(row.get("isActive")),
        "status": row.get("editorialStatus") or "pending_review",
        "rejectionReason": row.get("rejectionReason") or "",
        "internalNotes": row.get("internalNotes") or "",
        "submittedAt": str(row.get("creationDate") or ""),
        "reviewedAt": str(row.get("reviewedAt") or "") if row.get("reviewedAt") else None,
        "cityIds": cities or [],
        "responseType": row.get("responseType") if is_poll else None,
        "politician": _politician_block(row),
    }


def _city_ids_for_ballot(cursor, ballot_id: int) -> list[int]:
    cursor.execute(
        "SELECT cityID FROM ballotLocation WHERE ballotID = %(id)s",
        {"id": ballot_id},
    )
    return [int(r["cityID"]) for r in (cursor.fetchall() or []) if r.get("cityID") is not None]


def load_ballot_request(cursor, ballot_id: int, ballot_kind: str) -> dict | None:
    cursor.execute(
        f"""
        SELECT b.*, {POLITICIAN_SELECT}
        FROM ballot b
        {POLITICIAN_JOIN}
        WHERE b.ballotID = %(id)s AND b.ballotKind = %(kind)s
        """,
        {"id": ballot_id, "kind": ballot_kind},
    )
    row = cursor.fetchone()
    if not row:
        return None

    cities = _city_ids_for_ballot(cursor, ballot_id) if ballot_kind == "CONSULTATION" else []

    cursor.execute(
        """
        SELECT status, note, changedAt, changedByAdminID
        FROM consultationStatusHistory
        WHERE ballotID = %(id)s
        ORDER BY changedAt ASC, historyID ASC
        """,
        {"id": ballot_id},
    )
    history = cursor.fetchall() or []

    detail = serialize_ballot_request(row, cities)
    detail["history"] = [
        {
            "status": h.get("status"),
            "note": h.get("note") or "",
            "changedAt": str(h.get("changedAt") or ""),
            "changedByAdminID": h.get("changedByAdminID"),
        }
        for h in history
    ]
    return detail


class AdminBallotRequestsList(Resource):
    ballot_kind = "CONSULTATION"

    method_decorators = [admin_token_required]

    def get(self):
        status_filter = (request.args.get("status") or "").strip()
        search = (request.args.get("search") or "").strip().lower()

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        if self.ballot_kind == "CONSULTATION":
            query = f"""
                SELECT b.*, GROUP_CONCAT(bl.cityID) AS cityIdsCsv, {POLITICIAN_SELECT}
                FROM ballot b
                LEFT JOIN ballotLocation bl ON bl.ballotID = b.ballotID
                {POLITICIAN_JOIN}
                WHERE b.ballotKind = 'CONSULTATION'
            """
        else:
            query = f"""
                SELECT b.*, {POLITICIAN_SELECT}
                FROM ballot b
                {POLITICIAN_JOIN}
                WHERE b.ballotKind = 'SURVEY'
            """
        params: dict = {}
        if status_filter and status_filter != "all":
            query += " AND b.editorialStatus = %(status)s"
            params["status"] = status_filter
        if search:
            query += (
                " AND (LOWER(b.titleText) LIKE %(q)s OR LOWER(b.details) LIKE %(q)s"
                " OR LOWER(COALESCE(b.subtitleText, '')) LIKE %(q)s"
                " OR LOWER(COALESCE(pa.fullName, '')) LIKE %(q)s"
                " OR LOWER(COALESCE(pa.email, '')) LIKE %(q)s)"
            )
            params["q"] = f"%{search}%"
        if self.ballot_kind == "CONSULTATION":
            query += " GROUP BY b.ballotID"
        query += " ORDER BY b.creationDate DESC, b.ballotID DESC"

        try:
            cursor.execute(query, params)
            rows = cursor.fetchall() or []
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500

        conn.close()
        out = []
        for row in rows:
            cities_csv = row.pop("cityIdsCsv", None) or ""
            cities = [int(x) for x in str(cities_csv).split(",") if x.strip().isdigit()]
            out.append(serialize_ballot_request(row, cities))
        return jsonify(out)


class AdminBallotRequestDetail(Resource):
    ballot_kind = "CONSULTATION"
    method_decorators = [admin_token_required]

    def get(self, request_id: int):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        detail = load_ballot_request(cursor, int(request_id), self.ballot_kind)
        conn.close()
        if not detail:
            return {"error": "request not found"}, 404
        return jsonify(detail)


class _AdminBallotDecision(Resource):
    ballot_kind = "CONSULTATION"
    action = ""
    target_status = ""
    activate = False
    notify_on_approve = False

    method_decorators = [admin_token_required]

    def post(self, request_id: int):
        admin_id = decode_admin_id()
        notes = _notes_from_request()
        reason = _reason_from_request()
        ballot_id = int(request_id)

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT ballotID, titleText, editorialStatus
            FROM ballot WHERE ballotID = %(id)s AND ballotKind = %(kind)s
            """,
            {"id": ballot_id, "kind": self.ballot_kind},
        )
        row = cursor.fetchone()
        if not row:
            conn.close()
            return {"error": "request not found"}, 404

        current = row.get("editorialStatus") or "pending_review"
        if current in ("approved", "rejected") and self.target_status != current:
            conn.close()
            return {"error": f"cannot {self.action} from status {current}"}, 409

        feedback_note = reason or notes
        try:
            cursor.execute(
                """
                UPDATE ballot
                SET editorialStatus = %(status)s,
                    isActive = %(active)s,
                    internalNotes = %(notes)s,
                    rejectionReason = %(reason)s,
                    reviewedAt = %(reviewed)s,
                    reviewedByAdminID = %(admin)s
                WHERE ballotID = %(id)s
                """,
                {
                    "status": self.target_status,
                    "active": 1 if self.activate else 0,
                    "notes": notes or None,
                    "reason": feedback_note
                    if self.target_status in ("rejected", "changes_requested")
                    else None,
                    "reviewed": datetime.utcnow(),
                    "admin": admin_id,
                    "id": ballot_id,
                },
            )
            _record_history(
                cursor,
                ballot_id,
                self.target_status,
                feedback_note,
                admin_id,
            )

            if self.activate and self.notify_on_approve:
                city_ids = _city_ids_for_ballot(cursor, ballot_id)
                notify_consultation_published(
                    cursor,
                    ballot_id,
                    row.get("titleText") or "",
                    city_ids,
                )

            conn.commit()
            detail = load_ballot_request(cursor, ballot_id, self.ballot_kind)
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500

        conn.close()
        return jsonify(detail)


def make_decision_classes(ballot_kind: str, prefix: str):
    class Approve(_AdminBallotDecision):
        action = "approve"
        target_status = "approved"
        activate = True
        notify_on_approve = ballot_kind == "CONSULTATION"

    class Reject(_AdminBallotDecision):
        action = "reject"
        target_status = "rejected"
        activate = False

    class RequestChanges(_AdminBallotDecision):
        action = "request_changes"
        target_status = "changes_requested"
        activate = False

    Approve.__name__ = f"AdminApprove{prefix}"
    Reject.__name__ = f"AdminReject{prefix}"
    RequestChanges.__name__ = f"AdminRequestChanges{prefix}"
    for cls in (Approve, Reject, RequestChanges):
        cls.ballot_kind = ballot_kind
    return Approve, Reject, RequestChanges
