"""Citizen API — favourite public figures."""
from flask_restful import Resource

from logic.db import DB
from logic.jwt_auth import token_required
from logic.request_payload import merged_payload


class addFavouritePublicFigure(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            pfID = merged_payload()["pfID"]
            UsID = merged_payload()["userID"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400
        if not pfID or not UsID:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                insert into publicFigureFavourites(userID, figureID)
                values (%(UsID)s, %(fID)s)
                """,
                {"UsID": UsID, "fID": pfID},
            )
            conn.close()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
        return {"message": "inserted"}, 200


class removeFavouritePublicFigure(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            pfID = merged_payload()["pfID"]
            UsID = merged_payload()["userID"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400
        if not pfID or not UsID:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                delete from publicFigureFavourites
                where userID = %(UsID)s and figureID = %(fID)s
                """,
                {"UsID": UsID, "fID": pfID},
            )
            conn.close()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
        return {"message": "inserted"}, 200


class getFavPublicFigure(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            userID = merged_payload()["userID"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400
        if not userID:
            return {"error": "empty post variables"}, 400
        query = """
            select publicFigure.figureID, PFname, picture, designation, answer, cityID, isGoldenVote
            from publicFigure
            left join (
                select * from publicFigureVotes where userID = %(userID)s
            ) as tt on publicFigure.figureID = tt.figureID
            where publicFigure.figureID in (
                select figureID from publicFigureFavourites where userID = %(userID)s
            )
        """
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(query, {"userID": userID})
            ret = cursor.fetchall()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
        for idx, row in enumerate(ret):
            ret[idx]["isLiked"] = row["answer"] is True
            ret[idx]["isDisliked"] = row["answer"] is False
        conn.close()
        return ret, 200
