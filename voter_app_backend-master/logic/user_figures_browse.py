"""Citizen API — browse public figures."""

from flask_restful import Resource



from logic.db import DB

from logic.jwt_auth import decode_citizen_user_id, token_required

from logic.request_payload import merged_payload

from logic.sql_errors import sql_error_response
from logic.politician_service import CITIZEN_VISIBLE_FIGURE_SQL
from logic.politician_service import own_figure_ids_for_user
from logic.vote_limits import golden_vote_used


_PICTURE_COALESCE = (
    "COALESCE(NULLIF(TRIM(publicFigure.picture), ''), NULLIF(TRIM(pa.picture), '')) AS picture"
)
_POLITICIAN_PICTURE_JOIN = (
    "LEFT JOIN politicianAccount pa ON pa.politicianID = publicFigure.politicianID"
)
_CITY_JOIN = "LEFT JOIN city ON city.cityID = publicFigure.cityID"
_FIGURE_LOCATION_COLS = (
    "publicFigure.cityID, city.cityName, publicFigure.territoryLabel"
)


def _normalize_bit(value):

    if value is None:

        return None

    if isinstance(value, bytes):

        return 1 if value in (b"\x01", b"\x01\x00") else 0

    if value is True:

        return 1

    if value is False:

        return 0

    try:

        return int(value)

    except (TypeError, ValueError):

        return None





def _annotate_like_flags(rows, golden_vote_used_flag=False, viewer_user_id=None):
    own_ids: set[int] = set()
    if viewer_user_id and rows:
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            own_ids = own_figure_ids_for_user(
                cursor,
                int(viewer_user_id),
                [int(row["figureID"]) for row in rows if row.get("figureID") is not None],
            )
        finally:
            conn.close()

    for idx, row in enumerate(rows):

        answer = _normalize_bit(row.get("answer"))

        is_golden_raw = row.get("isGoldenvote")

        is_golden = _normalize_bit(is_golden_raw) == 1

        has_voted = answer is not None



        rows[idx]["hasVoted"] = has_voted

        rows[idx]["currentVote"] = answer if has_voted else None

        rows[idx]["isGoldenVote"] = 1 if is_golden else 0

        rows[idx]["goldenVoteUsed"] = golden_vote_used_flag

        rows[idx]["isLiked"] = answer == 1 and not is_golden

        rows[idx]["isDisliked"] = answer == 0 and not is_golden

        rows[idx]["isVerified"] = _normalize_bit(row.get("isVerified")) == 1

        figure_id = row.get("figureID")
        rows[idx]["isOwnProfile"] = (
            int(figure_id) in own_ids if figure_id is not None else False
        )

    return rows





class getPublicFigure(Resource):

    method_decorators = [token_required]



    def post(self):

        try:

            userID = merged_payload()["userID"]

        except Exception as e:

            return {"error": "incorrect post variables"}, 400

        if not userID:

            return {"error": "empty post variables"}, 400

        try:
            token_user_id = decode_citizen_user_id()
            if int(token_user_id) != int(userID):
                return {"error": "user mismatch"}, 403
        except ValueError:
            return {"message": "Token is invalid"}, 403

        query = (
            """
            select publicFigure.figureID, PFname, """
            + _PICTURE_COALESCE
            + """, designation, answer, """
            + _FIGURE_LOCATION_COLS
            + """, isGoldenvote,
                   publicFigure.isVerified
            from publicFigure
            """
            + _POLITICIAN_PICTURE_JOIN
            + """
            """
            + _CITY_JOIN
            + """
            left join (
                select * from publicFigureVotes where userID = %(userID)s
            ) as tt on publicFigure.figureID = tt.figureID
            WHERE 1=1
            """
            + CITIZEN_VISIBLE_FIGURE_SQL
        )

        conn = DB.connection.get_connection()

        cursor = conn.cursor(dictionary=True)

        try:

            cursor.execute(query, {"userID": userID})

            ret = cursor.fetchall()

            used_golden = golden_vote_used(cursor, int(userID))

        except Exception as e:

            conn.close()

            return sql_error_response(e, context="getPublicFigures")

        conn.close()

        return _annotate_like_flags(ret, used_golden, int(userID)), 200





class getPublicFigureDetail(Resource):

    method_decorators = [token_required]



    def post(self):

        try:

            pfID = int(merged_payload()["pfID"])

            userID = decode_citizen_user_id()

        except Exception as e:

            return {"error": "incorrect post variables"}, 400

        if not pfID:

            return {"error": "empty post variables"}, 400



        conn = DB.connection.get_connection()

        cursor = conn.cursor(dictionary=True)

        try:

            query = (
                """
                select publicFigure.figureID, PFname, """
                + _PICTURE_COALESCE
                + """, designation, """
                + _FIGURE_LOCATION_COLS
                + """,
                       pfVotes.answer, pfVotes.isGoldenvote, publicFigure.isVerified
                from publicFigure
                """
                + _POLITICIAN_PICTURE_JOIN
                + """
                """
                + _CITY_JOIN
                + """
                left join publicFigureVotes pfVotes
                  on pfVotes.figureID = publicFigure.figureID
                 and pfVotes.userID = %(userID)s
                where publicFigure.figureID = %(pfID)s
                """
                + CITIZEN_VISIBLE_FIGURE_SQL
            )
            cursor.execute(
                query,
                {"pfID": pfID, "userID": userID},
            )

            results = cursor.fetchall()

            used_golden = golden_vote_used(cursor, userID)

        except Exception as e:

            conn.close()

            return sql_error_response(e, context="getPublicFigure")

        conn.close()

        return _annotate_like_flags(results, used_golden, userID)





class getVotedThisWeekPublicFigure(Resource):

    method_decorators = [token_required]



    def post(self):

        try:

            userID = merged_payload()["userID"]

        except Exception as e:

            return {"error": "incorrect post variables"}, 400

        if not userID:

            return {"error": "empty post variables"}, 400

        query = (
            """
            select publicFigure.figureID, PFname, """
            + _PICTURE_COALESCE
            + """, designation, answer, """
            + _FIGURE_LOCATION_COLS
            + """, isGoldenvote,
                   publicFigure.isVerified
            from publicFigure
            """
            + _POLITICIAN_PICTURE_JOIN
            + """
            """
            + _CITY_JOIN
            + """
            join (
                select * from publicFigureVotes where userID = %(userID)s
            ) as tt on publicFigure.figureID = tt.figureID
            WHERE 1=1
            """
            + CITIZEN_VISIBLE_FIGURE_SQL
        )

        conn = DB.connection.get_connection()

        cursor = conn.cursor(dictionary=True)

        try:

            cursor.execute(query, {"userID": userID})

            ret = cursor.fetchall()

            used_golden = golden_vote_used(cursor, int(userID))

        except Exception as e:

            conn.close()

            return sql_error_response(e, context="getVotedThisWeekPublicFigure")

        conn.close()

        return _annotate_like_flags(ret, used_golden, int(userID)), 200





class getNotvotedThisWeek(Resource):

    method_decorators = [token_required]



    def post(self):

        try:

            user_id = int(merged_payload()["userID"])

        except Exception as e:

            return {"error": "incorrect post variables"}, 400

        if not user_id:

            return {"error": "empty post variables"}, 400



        conn = DB.connection.get_connection()

        cursor = conn.cursor(dictionary=True)

        try:

            query = (
                """
                select publicFigure.figureID, PFname, """
                + _PICTURE_COALESCE
                + """, designation, answer, """
                + _FIGURE_LOCATION_COLS
                + """, isGoldenvote,
                       publicFigure.isVerified
                from publicFigureVotingHistory
                join publicFigure on publicFigureVotingHistory.figureID = publicFigure.figureID
                """
                + _POLITICIAN_PICTURE_JOIN
                + """
                """
                + _CITY_JOIN
                + """
                where publicFigureVotingHistory.userID = %(userID)s
                  and publicFigureVotingHistory.voteTime < NOW() - interval 7 day
                  and publicFigureVotingHistory.figureID not in (
                      select figureID from publicFigureVotes where userID = %(userID)s
                  )
                """
                + CITIZEN_VISIBLE_FIGURE_SQL
            )
            cursor.execute(
                query,
                {"userID": user_id},
            )

            results = cursor.fetchall()

        except Exception as e:

            conn.close()

            return sql_error_response(e, context="getNotvotedThisWeek")

        conn.close()

        return results

