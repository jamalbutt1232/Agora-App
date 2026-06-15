"""Citizen API — favourite public figures."""
import logging

from flask_restful import Resource
from mysql.connector.errors import IntegrityError

from logic.db import DB
from logic.json_safe import json_safe_data, json_safe_row
from logic.jwt_auth import token_required
from logic.request_payload import merged_payload
from logic.sql_errors import log_handler_error

logger = logging.getLogger(__name__)


def _favourite_insert_message(cursor) -> str:
    """INSERT IGNORE: rowcount 0 means duplicate primary key."""
    return "already favourited" if cursor.rowcount == 0 else "inserted"


def _run_favourite_insert(cursor, conn, sql: str, params: dict) -> str:
    try:
        cursor.execute(sql, params)
        conn.commit()
        return _favourite_insert_message(cursor)
    except IntegrityError:
        conn.rollback()
        return "already favourited"


def _figure_vote_flags(row: dict) -> dict:
    out = json_safe_row(row)
    out["isLiked"] = row.get("answer") is True
    out["isDisliked"] = row.get("answer") is False
    return out


class addFavouritePublicFigure(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            pfID = merged_payload()["pfID"]
            UsID = merged_payload()["userID"]
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
        if not pfID or not UsID:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            message = _run_favourite_insert(
                cursor,
                conn,
                """
                INSERT IGNORE INTO publicFigureFavourites(userID, figureID)
                VALUES (%(UsID)s, %(fID)s)
                """,
                {"UsID": UsID, "fID": pfID},
            )
        except Exception as e:
            conn.rollback()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        finally:
            conn.close()
        return {"message": message}, 200


class removeFavouritePublicFigure(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            pfID = merged_payload()["pfID"]
            UsID = merged_payload()["userID"]
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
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
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        return {"message": "inserted"}, 200


class getFavPublicFigure(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            userID = merged_payload()["userID"]
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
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
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        for idx, row in enumerate(ret):
            ret[idx] = _figure_vote_flags(row)
        conn.close()
        return ret, 200


class addFavouriteBallot(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            ballotID = merged_payload()["ballotID"]
            userID = merged_payload()["userID"]
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
        if not ballotID or not userID:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            message = _run_favourite_insert(
                cursor,
                conn,
                """
                INSERT IGNORE INTO ballotFavourites(userID, ballotID)
                VALUES (%(userID)s, %(ballotID)s)
                """,
                {"userID": userID, "ballotID": ballotID},
            )
        except Exception as e:
            conn.rollback()
            if e.__class__.__module__.startswith("mysql"):
                logger.error(
                    "addFavouriteBallot failed errno=%s (table ballotFavourites): %s",
                    getattr(e, "errno", None),
                    e,
                )
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        finally:
            conn.close()
        return {"message": message}, 200


class removeFavouriteBallot(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            ballotID = merged_payload()["ballotID"]
            userID = merged_payload()["userID"]
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
        if not ballotID or not userID:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                DELETE FROM ballotFavourites
                WHERE userID = %(userID)s AND ballotID = %(ballotID)s
                """,
                {"userID": userID, "ballotID": ballotID},
            )
            conn.close()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        return {"message": "removed"}, 200


class getAllFavourites(Resource):
    """Combined favourites: politicians, consultations, polls."""

    method_decorators = [token_required]

    def post(self):
        try:
            userID = merged_payload()["userID"]
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
        if not userID:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                SELECT publicFigure.figureID, PFname, picture, designation, answer, cityID,
                       COALESCE(isGoldenVote, 0) AS isGoldenVote
                FROM publicFigure
                LEFT JOIN (
                    SELECT * FROM publicFigureVotes WHERE userID = %(userID)s
                ) AS tt ON publicFigure.figureID = tt.figureID
                WHERE publicFigure.figureID IN (
                    SELECT figureID FROM publicFigureFavourites WHERE userID = %(userID)s
                )
                ORDER BY PFname ASC
                """,
                {"userID": userID},
            )
            politicians = cursor.fetchall() or []
            politicians = [_figure_vote_flags(row) for row in politicians]

            ballot_filter = """
                AND b.isActive = 1
                AND COALESCE(b.editorialStatus, 'approved') = 'approved'
            """
            cursor.execute(
                f"""
                SELECT b.ballotID AS questionPollID, b.titleText AS QuestionText,
                       b.details, b.endDate AS endDate, b.picture
                FROM ballotFavourites bf
                INNER JOIN ballot b ON b.ballotID = bf.ballotID
                WHERE bf.userID = %(userID)s
                  AND b.ballotKind = 'CONSULTATION'
                  {ballot_filter}
                ORDER BY b.creationDate DESC
                """,
                {"userID": userID},
            )
            consultations = cursor.fetchall() or []
            consultations = [json_safe_row(row) for row in consultations]
            for idx, row in enumerate(consultations):
                if row.get("endDate"):
                    consultations[idx]["endDate"] = str(row["endDate"])

            cursor.execute(
                f"""
                SELECT s.surveyID, s.surveyText, s.questionText, s.details,
                       s.enddate AS endDate, s.responseType, st.nameKey AS topicNameKey
                FROM ballotFavourites bf
                INNER JOIN ballot b ON b.ballotID = bf.ballotID
                INNER JOIN survey s ON s.surveyID = bf.ballotID
                LEFT JOIN surveyTopic st ON st.topicID = s.topicID
                WHERE bf.userID = %(userID)s
                  AND b.ballotKind = 'SURVEY'
                  {ballot_filter}
                ORDER BY s.creationdate DESC
                """,
                {"userID": userID},
            )
            polls = cursor.fetchall() or []
            polls = [json_safe_row(row) for row in polls]
            for idx, row in enumerate(polls):
                if row.get("endDate"):
                    polls[idx]["endDate"] = str(row["endDate"])
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500

        conn.close()
        return json_safe_data(
            {
                "politicians": politicians,
                "consultations": consultations,
                "polls": polls,
            }
        ), 200
