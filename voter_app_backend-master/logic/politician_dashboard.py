"""Verified politician dashboard — public figure + published ballot vote stats."""
from __future__ import annotations

from flask import jsonify
from flask_restful import Resource

from logic.db import DB
from logic.jwt_auth import decode_citizen_user_id, token_required
from logic.politician_export import require_verified_politician_for_export
from logic.politician_service import EXPORT_POLITICIAN_ONLY_ERROR
from logic.sql_errors import log_handler_error


def _normalize_bit(value) -> int:
    if value is None:
        return 0
    if isinstance(value, bytes):
        return 1 if value in (b"\x01", b"\x01\x00") else 0
    if value is True:
        return 1
    if value is False:
        return 0
    try:
        return int(value)
    except (TypeError, ValueError):
        return 0


def _consultation_vote_counts(cursor, ballot_id: int) -> dict[str, int]:
    cursor.execute(
        """
        SELECT
            SUM(CASE WHEN optionValue = 1 THEN 1 ELSE 0 END) AS yesVotes,
            SUM(CASE WHEN optionValue = 0 THEN 1 ELSE 0 END) AS noVotes,
            SUM(CASE WHEN optionValue IS NULL THEN 1 ELSE 0 END) AS abstainVotes,
            COUNT(*) AS totalVotes
        FROM ballotVote
        WHERE ballotID = %(id)s
        """,
        {"id": ballot_id},
    )
    row = cursor.fetchone() or {}
    return {
        "yesVotes": int(row.get("yesVotes") or 0),
        "noVotes": int(row.get("noVotes") or 0),
        "abstainVotes": int(row.get("abstainVotes") or 0),
        "totalVotes": int(row.get("totalVotes") or 0),
    }


def _survey_vote_counts(cursor, ballot_id: int) -> dict:
    cursor.execute(
        """
        SELECT
            SUM(CASE WHEN answer = 1 THEN 1 ELSE 0 END) AS yesVotes,
            SUM(CASE WHEN answer = 0 THEN 1 ELSE 0 END) AS noVotes,
            SUM(CASE WHEN answer IS NULL THEN 1 ELSE 0 END) AS abstainVotes,
            COUNT(*) AS totalVotes,
            ROUND(AVG(CASE WHEN answer BETWEEN 1 AND 5 THEN answer END), 2) AS avgRating,
            SUM(CASE WHEN answer = 1 THEN 1 ELSE 0 END) AS count1,
            SUM(CASE WHEN answer = 2 THEN 1 ELSE 0 END) AS count2,
            SUM(CASE WHEN answer = 3 THEN 1 ELSE 0 END) AS count3,
            SUM(CASE WHEN answer = 4 THEN 1 ELSE 0 END) AS count4,
            SUM(CASE WHEN answer = 5 THEN 1 ELSE 0 END) AS count5
        FROM surveyVotes
        WHERE surveyID = %(id)s
        """,
        {"id": ballot_id},
    )
    row = cursor.fetchone() or {}
    return {
        "yesVotes": int(row.get("yesVotes") or 0),
        "noVotes": int(row.get("noVotes") or 0),
        "abstainVotes": int(row.get("abstainVotes") or 0),
        "totalVotes": int(row.get("totalVotes") or 0),
        "avgRating": float(row["avgRating"]) if row.get("avgRating") is not None else None,
        "count1": int(row.get("count1") or 0),
        "count2": int(row.get("count2") or 0),
        "count3": int(row.get("count3") or 0),
        "count4": int(row.get("count4") or 0),
        "count5": int(row.get("count5") or 0),
    }


def _public_figure_block(cursor, figure_id: int) -> dict | None:
    cursor.execute(
        """
        SELECT figureID, PFname, designation, picture
        FROM publicFigure
        WHERE figureID = %(id)s
        LIMIT 1
        """,
        {"id": figure_id},
    )
    row = cursor.fetchone()
    if not row:
        return None

    cursor.execute(
        """
        SELECT answer, COALESCE(isGoldenvote, 0) AS isGolden, COUNT(*) AS frequency
        FROM publicFigureVotes
        WHERE figureID = %(figureID)s
        GROUP BY answer, isGolden
        """,
        {"figureID": figure_id},
    )
    vote_rows = cursor.fetchall() or []
    likes = dislikes = golden_votes = 0
    for vr in vote_rows:
        if _normalize_bit(vr.get("isGolden")):
            golden_votes += int(vr.get("frequency") or 0)
            continue
        ans = _normalize_bit(vr.get("answer"))
        freq = int(vr.get("frequency") or 0)
        if ans == 1:
            likes += freq
        elif ans == 0:
            dislikes += freq

    cursor.execute(
        """
        SELECT figureID, answer, frequency, recordDate
        FROM voteHistory
        WHERE figureID = %(fID)s
        UNION ALL
        SELECT figureID, answer, frequency, recordDate
        FROM totalVotes
        WHERE figureID = %(fID)s AND recordDate = CURDATE()
        ORDER BY recordDate ASC
        """,
        {"fID": figure_id},
    )
    trend = cursor.fetchall() or []
    for idx, tr in enumerate(trend):
        trend[idx]["recordDate"] = str(tr["recordDate"])

    return {
        "figureId": int(row["figureID"]),
        "name": row.get("PFname") or "",
        "designation": row.get("designation"),
        "picture": row.get("picture"),
        "likes": likes,
        "dislikes": dislikes,
        "goldenVotes": golden_votes,
        "trend": trend,
    }


def _approved_ballot_filter() -> str:
    return """
        AND b.isActive = 1
        AND COALESCE(b.editorialStatus, 'approved') = 'approved'
    """


class PoliticianDashboard(Resource):
    """GET /politician/dashboard — vote stats for verified politician."""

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
            figure_id = politician_row.get("figureID")
            public_figure = None
            if figure_id:
                public_figure = _public_figure_block(cursor, int(figure_id))

            ballot_filter = _approved_ballot_filter()
            cursor.execute(
                f"""
                SELECT b.ballotID, b.titleText, b.details, b.endDate
                FROM ballot b
                WHERE b.submittedByPoliticianID = %(pid)s
                  AND b.ballotKind = 'CONSULTATION'
                  {ballot_filter}
                ORDER BY b.creationDate DESC, b.ballotID DESC
                """,
                {"pid": politician_id},
            )
            consultation_rows = cursor.fetchall() or []
            consultations = []
            for row in consultation_rows:
                bid = int(row["ballotID"])
                consultations.append(
                    {
                        "id": bid,
                        "title": row.get("titleText") or "",
                        "details": row.get("details") or "",
                        "endDate": str(row["endDate"]) if row.get("endDate") else None,
                        "votes": _consultation_vote_counts(cursor, bid),
                    }
                )

            cursor.execute(
                f"""
                SELECT b.ballotID, b.titleText, b.subtitleText, b.details,
                       b.endDate, b.responseType
                FROM ballot b
                WHERE b.submittedByPoliticianID = %(pid)s
                  AND b.ballotKind = 'SURVEY'
                  {ballot_filter}
                ORDER BY b.creationDate DESC, b.ballotID DESC
                """,
                {"pid": politician_id},
            )
            poll_rows = cursor.fetchall() or []
            polls = []
            for row in poll_rows:
                bid = int(row["ballotID"])
                polls.append(
                    {
                        "id": bid,
                        "title": row.get("subtitleText") or row.get("titleText") or "",
                        "questionText": row.get("titleText") or "",
                        "details": row.get("details") or "",
                        "endDate": str(row["endDate"]) if row.get("endDate") else None,
                        "responseType": row.get("responseType") or "BINARY_NULLABLE",
                        "votes": _survey_vote_counts(cursor, bid),
                    }
                )
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500

        conn.close()
        return jsonify(
            {
                "publicFigure": public_figure,
                "consultations": consultations,
                "polls": polls,
            }
        )


def register_politician_dashboard_routes(api) -> None:
    api.add_resource(PoliticianDashboard, "/politician/dashboard")
