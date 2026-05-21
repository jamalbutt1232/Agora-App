"""
Consultation / question poll routes (extracted from userCore for maintainability).
"""
from flask import request
from flask_restful import Resource

from logic.db import DB
from logic.jwt_auth import token_required
from logic.request_payload import merged_payload


def _format_question_rows(rows):
    for idx, row in enumerate(rows):
        rows[idx]["creationdate"] = str(rows[idx]["creationdate"])
        rows[idx]["endDate"] = str(rows[idx]["endDate"])
    return rows


class getAllQuestions(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            userID = merged_payload()["userID"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400
        if not userID:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
               select questionPoll.questionPollID, QuestionText, picture, creationdate,
                      endDate, answer, details, users.cityID
               from questionPoll
               left join (
                   select * from questionPollVotes where userID = %(userID)s
               ) as tt on questionPoll.questionPollID = tt.questionPollID
               inner join questionPollLocations
                   on questionPoll.questionPollID = questionPollLocations.questionPollID
               join users on users.cityID = questionPollLocations.cityID
               where users.userID = %(userID)s
                """,
                {"userID": userID},
            )
            res = cursor.fetchall()
            conn.close()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
        return _format_question_rows(res), 200


class getQuestionByCity(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            cityID = merged_payload()["cityID"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400
        if not cityID:
            return {"error": "empty post variables"}, 400
        try:
            city_id_int = int(cityID)
        except (TypeError, ValueError):
            return {"error": "invalid cityID"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                select questionPoll.questionPollID, QuestionText, picture,
                       creationdate, details, endDate
                from questionPoll
                join questionPollLocations
                    on questionPoll.questionPollID = questionPollLocations.questionPollID
                where cityID = %(cityID)s and isActive = 1
                """,
                {"cityID": city_id_int},
            )
            res = cursor.fetchall()
            conn.close()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500

        return _format_question_rows(res), 200


class voteOnQuestion(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            qID = merged_payload()["questionID"]
            userID = merged_payload()["userID"]
            vote = merged_payload()["vote"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400

        if qID is None or userID is None or vote is None:
            return {"error": "empty post variables"}, 400

        if str(qID).strip() == "" or str(userID).strip() == "" or str(vote).strip() == "":
            return {"error": "empty post variables"}, 400

        try:
            qID = int(qID)
            userID = int(userID)
            vote = int(vote)
        except Exception as e:
            return {"error": "invalid post variables", "exception": str(e)}, 400

        if vote not in [0, 1]:
            return {"error": "invalid vote value"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        try:
            cursor.execute("SET @stat = 0")
            cursor.execute(
                """
                CALL voteOnQuestion(
                    %(userID)s,
                    %(questionID)s,
                    %(vote)s,
                    @stat
                )
                """,
                {
                    "userID": userID,
                    "questionID": qID,
                    "vote": vote,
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
            return {"error": "quiz expired or not active"}, 400
        if res == -2:
            return {"error": "vote already exists"}, 400
        return {"message": "vote casted"}, 200


class getQuestionVotes(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            qID = merged_payload()["qID"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400
        if not qID:
            return {"error": "empty post variables"}, 400
        try:
            q_id_int = int(qID)
        except (TypeError, ValueError):
            return {"error": "invalid qID"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                select answer, count(*) as frequency from questionPollVotes
                where questionPollID = %(qID)s
                group by answer
                """,
                {"qID": q_id_int},
            )
            res = cursor.fetchall()
            conn.close()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
        return res, 200


class questionsInCityCount(Resource):
    method_decorators = [token_required]

    def post(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                select cityID, count(questionPollID) as count
                from questionPollLocations
                group by cityID
                """
            )
            ret = cursor.fetchall()
            conn.close()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
        return ret, 200


def register_question_routes(api):
    api.add_resource(getAllQuestions, "/user/getAllQuestions")
    api.add_resource(getQuestionByCity, "/user/getQuestionByCity")
    api.add_resource(voteOnQuestion, "/user/voteOnQuestion")
    api.add_resource(getQuestionVotes, "/user/getQuestionVotes")
    api.add_resource(questionsInCityCount, "/user/questionsInCityCount")
