"""
Consultation / question poll routes (extracted from userCore for maintainability).
"""
from flask import request
from flask_restful import Resource

from logic.db import DB
from logic.json_safe import json_safe_row
from logic.jwt_auth import decode_citizen_user_id, token_required
from logic.procedure_call import call_procedure_out_stat
from logic.request_payload import merged_payload
from logic.sql_errors import sql_error_response


def _pick_field(row: dict, *keys: str, default=""):
    """First matching key (handles Schema V2 view alias casing)."""
    for key in keys:
        if key in row and row[key] is not None:
            return row[key]
    return default


def _format_question_rows(rows):
    """Normalize date fields; tolerate missing keys after Schema V2 view changes."""
    for idx, row in enumerate(rows):
        r = json_safe_row(dict(row))
        created = _pick_field(r, "creationdate", "creationDate")
        end = _pick_field(r, "endDate", "enddate")
        r["creationdate"] = str(created) if created != "" else ""
        r["endDate"] = str(end) if end != "" else ""
        rows[idx] = _annotate_question_vote(r)
    return rows


def _normalize_vote_answer(value):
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


def _annotate_question_vote(row: dict) -> dict:
    answer = _normalize_vote_answer(row.get("answer"))
    has_voted = answer is not None
    row["answer"] = answer
    row["hasVoted"] = has_voted
    row["userAnswer"] = answer if has_voted else None
    return row


class getAllQuestions(Resource):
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
               select questionPoll.questionPollID, QuestionText, picture, creationdate,
                      enddate, answer, details, users.cityID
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
            return sql_error_response(e, context="getAllQuestions")
        return _format_question_rows(res), 200


class getQuestionByCity(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            cityID = merged_payload()["cityID"]
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
        if not cityID:
            return {"error": "empty post variables"}, 400
        try:
            city_id_int = int(cityID)
        except (TypeError, ValueError):
            return {"error": "invalid cityID"}, 400

        try:
            user_id = decode_citizen_user_id()
        except Exception as e:
            log_handler_error(e)
            return {"error": "invalid token"}, 403

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        sql_with_editorial = """
                SELECT b.ballotID AS questionPollID, b.titleText AS QuestionText, b.picture,
                       b.creationDate AS creationdate, b.details, b.endDate AS enddate,
                       b.resultsPublic, b.seeResultsBeforeVoting AS seeResultsbeforeVoting,
                       b.isActive, bv.optionValue AS answer
                FROM ballot b
                JOIN ballotLocation bl ON bl.ballotID = b.ballotID
                LEFT JOIN ballotVote bv
                    ON bv.ballotID = b.ballotID AND bv.userID = %(userID)s
                WHERE bl.cityID = %(cityID)s
                  AND b.ballotKind = 'CONSULTATION'
                  AND b.isActive = 1
                  AND COALESCE(b.editorialStatus, 'approved') = 'approved'
                  AND (b.startDate IS NULL OR b.startDate <= NOW())
                  AND (b.endDate IS NULL OR b.endDate >= NOW())
                """
        sql_legacy = """
                SELECT b.ballotID AS questionPollID, b.titleText AS QuestionText, b.picture,
                       b.creationDate AS creationdate, b.details, b.endDate AS enddate,
                       b.resultsPublic, b.seeResultsBeforeVoting AS seeResultsbeforeVoting,
                       b.isActive, bv.optionValue AS answer
                FROM ballot b
                JOIN ballotLocation bl ON bl.ballotID = b.ballotID
                LEFT JOIN ballotVote bv
                    ON bv.ballotID = b.ballotID AND bv.userID = %(userID)s
                WHERE bl.cityID = %(cityID)s
                  AND b.ballotKind = 'CONSULTATION'
                  AND b.isActive = 1
                """
        params = {"cityID": city_id_int, "userID": user_id}
        try:
            cursor.execute(sql_with_editorial, params)
            res = cursor.fetchall()
        except Exception:
            cursor.execute(sql_legacy, params)
            res = cursor.fetchall()
        conn.close()

        return _format_question_rows(res), 200


class voteOnQuestion(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            qID = merged_payload()["questionID"]
            userID = merged_payload()["userID"]
            vote = merged_payload()["vote"]
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400

        if qID is None or userID is None or vote is None:
            return {"error": "empty post variables"}, 400

        if str(qID).strip() == "" or str(userID).strip() == "" or str(vote).strip() == "":
            return {"error": "empty post variables"}, 400

        try:
            qID = int(qID)
            userID = int(userID)
            vote = int(vote)
        except Exception as e:
            log_handler_error(e)
            return {"error": "invalid post variables"}, 400

        if vote not in [0, 1]:
            return {"error": "invalid vote value"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        try:
            cursor.execute(
                """
                SELECT 1 AS ok FROM ballotVote
                WHERE userID = %(userID)s AND ballotID = %(ballotID)s
                LIMIT 1
                """,
                {"userID": userID, "ballotID": qID},
            )
            had_existing = cursor.fetchone() is not None

            res = call_procedure_out_stat(
                cursor,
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
            try:
                conn.commit()
            except Exception:
                pass
            conn.close()
        except Exception as e:
            conn.close()
            return sql_error_response(e, context="voteOnQuestion")

        if res == -1:
            return {"error": "quiz expired or not active"}, 400
        action = "updated" if res == 2 else "created"
        return {"message": f"vote {action}", "action": action}, 200


class getQuestionVotes(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            qID = merged_payload()["qID"]
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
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
            return sql_error_response(e, context="getQuestionVotes")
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
            return sql_error_response(e, context="questionsInCityCount")
        return ret, 200


def register_question_routes(api):
    api.add_resource(getAllQuestions, "/user/getAllQuestions")
    api.add_resource(getQuestionByCity, "/user/getQuestionByCity")
    api.add_resource(voteOnQuestion, "/user/voteOnQuestion")
    api.add_resource(getQuestionVotes, "/user/getQuestionVotes")
    api.add_resource(questionsInCityCount, "/user/questionsInCityCount")
