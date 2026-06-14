"""Politician ballot submission tracking for the mobile app."""
from __future__ import annotations

from flask import jsonify
from flask_restful import Resource

from logic.db import DB
from logic.jwt_auth import decode_citizen_user_id, token_required
from logic.politician_export import (
    _format_ballot_submission,
    _vote_counts_for_ballot,
    require_verified_politician_for_export,
)
from logic.politician_service import EXPORT_POLITICIAN_ONLY_ERROR
from logic.sql_errors import log_handler_error


def _admin_feedback(cursor, ballot_id: int, row: dict) -> str | None:
    status = row.get("editorialStatus") or "pending_review"
    if status == "rejected":
        reason = (row.get("rejectionReason") or "").strip()
        return reason or None
    if status == "changes_requested":
        cursor.execute(
            """
            SELECT note FROM consultationStatusHistory
            WHERE ballotID = %(id)s AND status = 'changes_requested'
            ORDER BY changedAt DESC, historyID DESC
            LIMIT 1
            """,
            {"id": ballot_id},
        )
        hist = cursor.fetchone()
        note = (hist.get("note") or "").strip() if hist else ""
        return note or (row.get("rejectionReason") or "").strip() or None
    return None


def _load_submissions(cursor, politician_id: int, ballot_kind: str) -> list[dict]:
    if ballot_kind == "CONSULTATION":
        cursor.execute(
            """
            SELECT b.*, GROUP_CONCAT(bl.cityID) AS cityIds
            FROM ballot b
            LEFT JOIN ballotLocation bl ON bl.ballotID = b.ballotID
            WHERE b.submittedByPoliticianID = %(pid)s
              AND b.ballotKind = 'CONSULTATION'
            GROUP BY b.ballotID
            ORDER BY b.creationDate DESC, b.ballotID DESC
            """,
            {"pid": politician_id},
        )
    else:
        cursor.execute(
            """
            SELECT b.*
            FROM ballot b
            WHERE b.submittedByPoliticianID = %(pid)s
              AND b.ballotKind = 'SURVEY'
            ORDER BY b.creationDate DESC, b.ballotID DESC
            """,
            {"pid": politician_id},
        )
    rows = cursor.fetchall() or []
    out: list[dict] = []
    for row in rows:
        bid = int(row["ballotID"])
        votes = _vote_counts_for_ballot(cursor, bid)
        item = _format_ballot_submission(row, votes)
        item["adminFeedback"] = _admin_feedback(cursor, bid, row)
        if ballot_kind == "CONSULTATION" and row.get("cityIds"):
            item["targetCityIds"] = [
                int(x) for x in str(row["cityIds"]).split(",") if str(x).strip().isdigit()
            ]
        out.append(item)
    return out


class MyBallotSubmissions(Resource):
    """GET /politician/my-submissions — verified politician's consultation & poll requests."""

    method_decorators = [token_required]

    def get(self):
        try:
            user_id = decode_citizen_user_id()
        except Exception:
            return {"error": "invalid token"}, 403

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            politician_row = require_verified_politician_for_export(cursor, user_id)
            if not politician_row:
                conn.close()
                return {"error": EXPORT_POLITICIAN_ONLY_ERROR}, 403

            politician_id = int(politician_row["politicianID"])
            consultations = _load_submissions(cursor, politician_id, "CONSULTATION")
            polls = _load_submissions(cursor, politician_id, "SURVEY")
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500

        conn.close()
        return jsonify({"consultations": consultations, "polls": polls})


def register_politician_my_submissions_routes(api) -> None:
    api.add_resource(MyBallotSubmissions, "/politician/my-submissions")
