"""Citizen API — rankings and leaderboards for public figures."""
from flask_restful import Resource

from logic.db import DB
from logic.json_safe import json_safe_data
from logic.jwt_auth import token_required
from logic.request_payload import merged_payload
from logic.sql_errors import log_handler_error


class mostGoldenLikes(Resource):
    method_decorators = [token_required]

    def post(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                select publicFigure.*, count(publicFigureVotes.figureID) as freq
                from publicFigureVotes
                join publicFigure on publicFigure.figureID = publicFigureVotes.figureID
                where isGoldenvote = 1
                group by publicFigureVotes.figureID
                order by freq desc
                limit 1
                """
            )
            ret = cursor.fetchall()
            conn.close()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        return json_safe_data(ret), 200


class mostLikedDisliked(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            limit = int(merged_payload()["limit"])
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
        if not limit:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                select publicFigureVotes.figureID, PFname, picture, sum(answer) as likes
                from publicFigureVotes
                join publicFigure on publicFigureVotes.figureID = publicFigure.figureID
                where COALESCE(publicFigureVotes.isGoldenvote, 0) = 0
                group by publicFigureVotes.figureID
                order by likes desc
                limit %(limit)s
                """,
                {"limit": limit},
            )
            results = cursor.fetchall()
            cursor.execute(
                """
                select publicFigureVotes.figureID, PFname, picture,
                       count(userID) - sum(answer) as dislikes
                from publicFigureVotes
                join publicFigure on publicFigureVotes.figureID = publicFigure.figureID
                where COALESCE(publicFigureVotes.isGoldenvote, 0) = 0
                group by publicFigureVotes.figureID
                order by dislikes desc
                limit %(limit)s
                """,
                {"limit": limit},
            )
            results2 = cursor.fetchall()
            cursor.execute(
                """
                SELECT pf.figureID, pf.PFname, pf.picture, pf.designation
                FROM publicFigure pf
                WHERE pf.figureID NOT IN (
                    SELECT DISTINCT pfv.figureID
                    FROM publicFigureVotes pfv
                    WHERE COALESCE(pfv.isGoldenvote, 0) = 0
                )
                ORDER BY pf.PFname ASC
                LIMIT %(limit)s
                """,
                {"limit": limit},
            )
            results3 = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        conn.close()
        for row in results:
            if row.get("likes") is not None:
                row["likes"] = int(row["likes"])
        for row in results2:
            if row.get("dislikes") is not None:
                row["dislikes"] = int(row["dislikes"])
        for row in results3:
            row["likes"] = 0
            row["dislikes"] = 0
            row["totalVotes"] = 0
        return json_safe_data([results, results2, results3]), 200


class likesDislikesRanking(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            pfID = int(merged_payload()["pfID"])
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
        if not pfID:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                select * from (
                    select publicFigureVotes.figureID,
                           RANK() OVER (order by sum(answer) desc) as ranking
                    from publicFigureVotes
                    join publicFigure on publicFigureVotes.figureID = publicFigure.figureID
                    where COALESCE(publicFigureVotes.isGoldenvote, 0) = 0
                    group by publicFigureVotes.figureID
                ) as t1
                where figureID = %(pfID)s
                """,
                {"pfID": pfID},
            )
            results = cursor.fetchall()
            cursor.execute(
                """
                select * from (
                    select publicFigureVotes.figureID,
                           RANK() OVER (order by (count(userID) - sum(answer)) desc) as ranking
                    from publicFigureVotes
                    join publicFigure on publicFigureVotes.figureID = publicFigure.figureID
                    where COALESCE(publicFigureVotes.isGoldenvote, 0) = 0
                    group by publicFigureVotes.figureID
                ) as t1
                where figureID = %(pfID)s
                """,
                {"pfID": pfID},
            )
            results2 = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        conn.close()
        return json_safe_data([results, results2]), 200
