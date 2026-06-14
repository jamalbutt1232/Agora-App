"""Admin API — consultations."""
from io import BytesIO
import base64

from flask import request
from flask_restful import Resource
from PIL import Image

from logic.db import DB
from logic.jwt_auth import admin_token_required as token_required
from logic.s3_storage import public_object_url, s3_bucket_name, upload_file_to_s3
from logic.request_payload import merged_payload
from logic.sql_validators import validate_city_ids_csv
from logic.procedure_call import drain_stored_results
from logic.sql_errors import log_handler_error

class addQuestion(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            cityID = merged_payload()['cityID']
            qText = merged_payload()['qText']
            # pic = merged_payload()['picture']
            endDate = merged_payload()['endDate']
            srbv = merged_payload()['srbv']
            details = merged_payload()['details']
            resultsPublic = merged_payload()['resultsPublic']
        except Exception as e:
            # print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not cityID or not qText or not endDate or not srbv or not resultsPublic or not details:
            return {'error': 'empty post variables'}, 400
        cityID = [int(x) for x in cityID.split(',')]
        try:
            results_public_bit = 1 if int(resultsPublic) else 0
            srbv_bit = 1 if int(srbv) else 0
        except (TypeError, ValueError):
            return {'error': 'invalid boolean fields'}, 400
        # create connection
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        qID = 0
        # exec query
        try:
            proc_args = [qText, 'null', endDate, results_public_bit, srbv_bit, 0, details, 0]
            cursor.callproc('addQuestion', proc_args)
            drain_stored_results(cursor)
            qID = int(proc_args[-1] or 0)
            if not qID:
                cursor.execute("SELECT LAST_INSERT_ID() AS id")
                row = cursor.fetchone()
                qID = int(row["id"]) if row else 0
            if not qID:
                conn.close()
                return {'error': 'SQL query fail'}, 500
            try:
                cursor.execute(
                    """
                    UPDATE ballot
                    SET editorialStatus = 'pending_review', isActive = 0
                    WHERE ballotID = %(id)s AND ballotKind = 'CONSULTATION'
                    """,
                    {"id": qID},
                )
                cursor.execute(
                    """
                    INSERT INTO consultationStatusHistory (ballotID, status, note)
                    VALUES (%(id)s, 'pending_review', 'Submitted for editorial review')
                    """,
                    {"id": qID},
                )
            except Exception:
                cursor.execute(
                    "UPDATE ballot SET isActive = 0 WHERE ballotID = %(id)s",
                    {"id": qID},
                )
            # print(qID)
            query = 'insert into ballotLocation(ballotID, cityID) values(%s, %s)'
            queryData = list([(qID, x) for x in cityID])
            cursor.executemany(query, queryData)
            conn.commit()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500 
        conn.close() 
        return {'rows affected': cursor.rowcount,
                'message': 'submitted for review',
                'consultationId': qID,
                'status': 'pending_review'}, 200
class getQuestions(Resource):
    method_decorators = [token_required]
    def post(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                '''
                select questionPoll.questionPollID, QuestionText, creationdate, enddate,
                 resultsPublic, seeResultsbeforeVoting, isActive, details from questionPoll
                '''
            )
            res = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        conn.close()
        for idx, row in enumerate(res):
            created = row.get("creationdate") or row.get("creationDate") or ""
            ended = row.get("enddate") or row.get("endDate") or ""
            res[idx]["creationDate"] = str(created)
            res[idx]["endDate"] = str(ended)
        return res, 200

class getQuestionCities(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            qID = merged_payload()['qID']
        except Exception as e:
            # print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not qID:
            return {'error': 'empty post variables'}, 400
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute("SET SESSION group_concat_max_len = 1000000")
            cursor.execute(
                """
                select questionPoll.questionPollID, QuestionText, creationdate, enddate,
                       resultsPublic, seeResultsbeforeVoting, isActive,
                       GROUP_CONCAT(cityID) as cities
                from questionPoll
                join questionPollLocations
                    on questionPoll.questionPollID = questionPollLocations.questionPollID
                where questionPoll.questionPollID = %(qID)s
                group by questionPoll.questionPollID
                """,
                {"qID": qID},
            )
            res = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        for idx, row in enumerate(res):
            created = row.get("creationdate") or row.get("creationDate") or ""
            ended = row.get("enddate") or row.get("endDate") or ""
            res[idx]["creationDate"] = str(created)
            res[idx]["endDate"] = str(ended)
        conn.close()
        return res, 200   

class questionVotesFiltered(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            qID = merged_payload()['qID']
            cityIDs = merged_payload()['cityIDs']
            filterCity = merged_payload()['filterCity']
            minAge = merged_payload()['minAge']
            maxAge = merged_payload()['maxAge']
            filterGender = merged_payload()['filterGender']
            gender = merged_payload()['gender']
        except Exception as e:
            # print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not qID:
            return {'error': 'empty post variables'}, 400

        city_ids_norm = validate_city_ids_csv(str(cityIDs or ""))
        if city_ids_norm is None:
            return {"error": "invalid cityIDs"}, 400

        # create connection
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            res = cursor.callproc(
                "filteredQuestionPollVotes",
                [qID, filterCity, city_ids_norm, minAge, maxAge, filterGender, gender],
            )
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        for result in cursor.stored_results():
            res = result.fetchall()
        
        conn.close()
        return res, 200
class deleteQuestion(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            qID = merged_payload()['qID']
        except Exception as e:
            #print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not qID:
            return {'error': 'empty post variables'}, 400
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                '''
                delete from ballot where ballotID = %(qID)s and ballotKind = 'CONSULTATION'
                '''
            , {'qID':qID})
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        conn.close()
        return {'rows affected': cursor.rowcount,
                'message': 'deleted'}, 200


def register_admin_question_routes(api):
    api.add_resource(addQuestion, "/admin/addQuestion")
    api.add_resource(getQuestions, "/admin/getQuestions")
    api.add_resource(getQuestionCities, "/admin/getQuestionCities")
    api.add_resource(questionVotesFiltered, "/admin/questionVotesFiltered")
    api.add_resource(deleteQuestion, "/admin/deleteQuestion")
