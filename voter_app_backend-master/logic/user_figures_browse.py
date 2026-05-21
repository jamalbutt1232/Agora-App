"""Citizen API — browse public figures."""
from flask_restful import Resource

from logic.db import DB
from logic.jwt_auth import token_required
from logic.request_payload import merged_payload


def _annotate_like_flags(rows):
    for idx, row in enumerate(rows):
        rows[idx]["isLiked"] = row["answer"] is True
        rows[idx]["isDisliked"] = row["answer"] is False
    return rows


class getPublicFigure(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            userID = merged_payload()["userID"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400
        if not userID:
            return {"error": "empty post variables"}, 400
        query = """
            select publicFigure.figureID, PFname, picture, designation, answer, cityID, isGoldenvote
            from publicFigure
            left join (
                select * from publicFigureVotes where userID = %(userID)s
            ) as tt on publicFigure.figureID = tt.figureID
        """
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(query, {"userID": userID})
            ret = cursor.fetchall()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
        conn.close()
        return _annotate_like_flags(ret), 200


class getPublicFigureDetail(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            pfID = int(merged_payload()["pfID"])
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400
        if not pfID:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                select publicFigure.figureID, PFname, picture, designation, cityID
                from publicFigure
                where publicFigure.figureID = %(pfID)s
                """,
                {"pfID": pfID},
            )
            results = cursor.fetchall()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
        conn.close()
        return results


class getVotedThisWeekPublicFigure(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            userID = merged_payload()["userID"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400
        if not userID:
            return {"error": "empty post variables"}, 400
        query = """
            select publicFigure.figureID, PFname, picture, designation, answer, cityID, isGoldenvote
            from publicFigure
            join (
                select * from publicFigureVotes where userID = %(userID)s
            ) as tt on publicFigure.figureID = tt.figureID
        """
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(query, {"userID": userID})
            ret = cursor.fetchall()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
        conn.close()
        return _annotate_like_flags(ret), 200


class getNotvotedThisWeek(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            user_id = int(merged_payload()["userID"])
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400
        if not user_id:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                select publicFigure.figureID, PFname, picture, designation, answer, cityID, isGoldenvote
                from publicFigureVotingHistory
                join publicFigure on publicFigureVotingHistory.figureID = publicFigure.figureID
                where publicFigureVotingHistory.userID = %(userID)s
                  and publicFigureVotingHistory.voteTime < NOW() - interval 7 day
                  and publicFigureVotingHistory.figureID not in (
                      select figureID from publicFigureVotes where userID = %(userID)s
                  )
                """,
                {"userID": user_id},
            )
            results = cursor.fetchall()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
        conn.close()
        return results
