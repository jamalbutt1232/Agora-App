"""Citizen API — vote and stats for public figures."""
from flask_restful import Resource

from logic.db import DB
from logic.jwt_auth import token_required
from logic.request_payload import merged_payload


class voteOnPublicFigure(Resource):
    method_decorators = [token_required]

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
        except Exception as e:
            return {"error": "invalid post variables", "exception": str(e)}, 400

        if vote not in [0, 1]:
            return {"error": "invalid vote value"}, 400
        if goldenVote not in [0, 1]:
            return {"error": "invalid goldenVote value"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        try:
            cursor.execute("SET @stat = 0")
            cursor.execute(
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
            cursor.execute("SELECT @stat AS stat")
            stat_row = cursor.fetchone()
            if isinstance(stat_row, dict):
                res = stat_row["stat"]
            else:
                res = stat_row[0]
            res = int(res)
            try:
                conn.commit()
            except Exception:
                pass
            conn.close()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500

        if res == -1:
            return {"error": "user out of daily votes"}, 400
        if res == -2:
            return {"error": "vote already exists"}, 400
        if res == -3:
            return {"error": "Golden vote already casted"}, 400
        return {"votes remaining": res, "message": "vote casted"}, 200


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
                select answer, count(*) as frequency from publicFigureVotes
                where figureID = %(figureID)s
                group by answer
                """,
                {"figureID": figureID},
            )
            res = cursor.fetchall()
            conn.close()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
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
            return {"error": "SQL query fail", "exception": str(e)}, 500
        conn.close()
        for idx, row in enumerate(ret):
            ret[idx]["recordDate"] = str(ret[idx]["recordDate"])
        return ret, 200
