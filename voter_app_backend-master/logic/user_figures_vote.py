"""Citizen API — vote and stats for public figures."""
from flask_restful import Resource

from logic.db import DB
from logic.jwt_auth import citizen_token_required, decode_citizen_user_id, token_required
from logic.politician_service import (
    SELF_VOTE_ERROR,
    citizen_owns_verified_public_figure,
)
from logic.procedure_call import call_procedure_out_stat
from logic.request_payload import merged_payload
from logic.sql_errors import sql_error_response
from logic.vote_limits import fetch_public_figure_vote_state, golden_vote_used


def _normalize_bit(value):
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


class voteOnPublicFigure(Resource):
    method_decorators = [citizen_token_required]

    def post(self):
        try:
            pfID = merged_payload()["figureID"]
            userID = merged_payload()["userID"]
            vote = merged_payload()["vote"]
            goldenVote = merged_payload()["goldenVote"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400

        if pfID is None or userID is None or vote is None or goldenVote is None:
            return {"error": "empty post variables"}, 400

        if (
            str(pfID).strip() == ""
            or str(userID).strip() == ""
            or str(vote).strip() == ""
            or str(goldenVote).strip() == ""
        ):
            return {"error": "empty post variables"}, 400

        try:
            userID = int(userID)
            pfID = int(pfID)
            vote = int(vote)
            goldenVote = int(goldenVote)
            token_user_id = decode_citizen_user_id()
            if token_user_id != userID:
                return {"error": "user mismatch"}, 403
        except ValueError as exc:
            if "not a citizen token" in str(exc).lower():
                return {"message": "Token is invalid"}, 403
            return {"error": "invalid post variables", "exception": str(exc)}, 400

        if vote not in [0, 1]:
            return {"error": "invalid vote value"}, 400
        if goldenVote not in [0, 1]:
            return {"error": "invalid goldenVote value"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        try:
            if citizen_owns_verified_public_figure(cursor, userID, pfID):
                conn.close()
                return {"error": SELF_VOTE_ERROR}, 403

            cursor.execute(
                """
                SELECT 1 AS ok FROM publicFigureVotes
                WHERE userID = %(userID)s AND figureID = %(figureID)s
                LIMIT 1
                """,
                {"userID": userID, "figureID": pfID},
            )
            had_existing = cursor.fetchone() is not None

            res = call_procedure_out_stat(
                cursor,
                """
                CALL addVote(
                    %(userID)s,
                    %(figureID)s,
                    %(vote)s,
                    %(goldenVote)s,
                    @stat
                )
                """,
                {
                    "userID": userID,
                    "figureID": pfID,
                    "vote": vote,
                    "goldenVote": goldenVote,
                },
            )
            if res == -4:
                conn.close()
                return {"error": "user not found"}, 400
            if res == -1:
                conn.close()
                return {"error": "user out of daily votes"}, 400
            if res == -3:
                conn.close()
                return {"error": "Golden vote already casted"}, 400

            vote_state = fetch_public_figure_vote_state(cursor, userID, pfID)
            used_golden = golden_vote_used(cursor, userID)
            try:
                conn.commit()
            except Exception:
                pass
            conn.close()
        except Exception as e:
            conn.close()
            err = str(e).lower()
            if "1062" in err and "publicfigurevotinghistory" in err:
                return {"error": "vote already exists"}, 400
            return sql_error_response(e, context="voteOnPublicFigure")

        action = "updated" if had_existing else "created"
        message = f"vote {action}"
        return {
            "votes remaining": res,
            "message": message,
            "action": action,
            "hasVoted": vote_state["hasVoted"],
            "currentVote": vote_state["currentVote"],
            "isGoldenVote": vote_state["isGoldenVote"],
            "goldenVoteUsed": used_golden,
        }, 200


class getPublicFigureVotes(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            figureID = merged_payload()["figureID"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400
        if not figureID:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                SELECT answer, COALESCE(isGoldenvote, 0) AS isGolden,
                       COUNT(*) AS frequency
                FROM publicFigureVotes
                WHERE figureID = %(figureID)s
                GROUP BY answer, isGolden
                """,
                {"figureID": figureID},
            )
            rows = cursor.fetchall()
            conn.close()
        except Exception as e:
            conn.close()
            return sql_error_response(e, context="getPublicFigureVotes")

        res = []
        for row in rows:
            res.append(
                {
                    "answer": _normalize_bit(row.get("answer")),
                    "isGolden": _normalize_bit(row.get("isGolden")),
                    "frequency": int(row.get("frequency") or 0),
                }
            )
        return res, 200


class getPublicFigureTrend(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            figureID = merged_payload()["figureID"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400
        if not figureID:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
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
                {"fID": figureID},
            )
            ret = cursor.fetchall()
        except Exception as e:
            conn.close()
            return sql_error_response(e, context="getPublicFigureTrend")
        conn.close()
        for idx, row in enumerate(ret):
            ret[idx]["recordDate"] = str(ret[idx]["recordDate"])
        return ret, 200
