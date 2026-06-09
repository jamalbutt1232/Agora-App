"""Admin API — surveys."""
from io import BytesIO
import base64

from flask import request
from flask_restful import Resource
from PIL import Image

from logic.db import DB
from logic.jwt_auth import admin_token_required as token_required
from logic.s3_storage import public_object_url, s3_bucket_name, upload_file_to_s3
from logic.json_safe import json_safe_row
from logic.request_payload import merged_payload
from logic.survey_aggregates import admin_survey_aggregate_joins, admin_survey_aggregate_sql
from logic.survey_response_types import ALL_RESPONSE_TYPES, SCALE_TYPES, normalize_response_type
from logic.ballot_options import seed_ballot_options
from logic.sql_errors import log_handler_error

class addSurvey(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            sText = merged_payload()['sText']
            endDate = merged_payload()['endDate']
            srbv = merged_payload()['srbv']
            details = merged_payload()['details']
            resultsPublic = merged_payload()['resultsPublic']
            questionText = (merged_payload().get('questionText') or sText).strip()
            responseType = (merged_payload().get('responseType') or 'BINARY_NULLABLE').strip().upper()
            topicID = (merged_payload().get('topicID') or '').strip()

        except Exception as e:
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not sText or not endDate or not srbv or not resultsPublic or not details:
            return {'error': 'empty post variables'}, 400

        responseType = normalize_response_type(responseType)
        if responseType not in ALL_RESPONSE_TYPES:
            return {'error': 'invalid responseType'}, 400

        topic_val = None
        if topicID:
            try:
                topic_val = int(topicID)
            except ValueError:
                return {'error': 'invalid topicID'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        q = '''
        insert into ballot(
            ballotKind, subtitleText, titleText, topicID, responseType,
            endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
        )
        values (
            'SURVEY', %(sText)s, %(questionText)s, %(topicID)s, %(responseType)s,
            %(endDate)s, %(resultsPublic)s, %(seeResultsBeforeVoting)s, True, %(details)s
        );
        '''

        rowsAffected = 0
        try:
            cursor.execute(
                q,
                {
                    'sText': sText,
                    'questionText': questionText,
                    'topicID': topic_val,
                    'responseType': responseType,
                    'endDate': endDate,
                    'resultsPublic': resultsPublic,
                    'seeResultsBeforeVoting': srbv,
                    'details': details,
                },
            )
            rowsAffected = cursor.rowcount
            ballot_id = cursor.lastrowid
            if ballot_id:
                seed_ballot_options(cursor, int(ballot_id), responseType, 'SURVEY')
            conn.commit()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500 
        conn.close() 
        return {'rows affected': rowsAffected,
                'message': 'added succesfully'}, 200


class getSurveys(Resource):
    method_decorators = [token_required]
    def post(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                f'''
                 SELECT survey.*, {admin_survey_aggregate_sql()}
                 FROM survey
                 {admin_survey_aggregate_joins()}
                '''
            )
            res = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        conn.close()
        for idx, row in enumerate(res):
            res[idx] = json_safe_row(dict(row))
            created = res[idx].get("creationdate") or res[idx].get("creationDate") or ""
            ended = res[idx].get("enddate") or res[idx].get("endDate") or ""
            res[idx]["creationDate"] = str(created)
            res[idx]["endDate"] = str(ended)
            rt = normalize_response_type(res[idx].get('responseType'))
            res[idx]['responseType'] = rt
            if rt in SCALE_TYPES:
                res[idx]['count_true'] = None
                res[idx]['count_false'] = None
            else:
                res[idx]['avg_rating'] = None
                res[idx]['count_1'] = None
                res[idx]['count_2'] = None
                res[idx]['count_3'] = None
                res[idx]['count_4'] = None
                res[idx]['count_5'] = None
        return res, 200


class deleteSurvey(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            sID = merged_payload()['sID']
        except Exception as e:
           # print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not sID:
            return {'error': 'empty post variables'}, 400
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        rc=0
        try:
            cursor.execute(
                '''
                delete from ballot where ballotID = %(sID)s and ballotKind = 'SURVEY'
                '''
            , {'sID':sID})
            rc=cursor.rowcount
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        conn.close()
        return {'rows affected': rc,
                'message': 'deleted'}, 200
        
class getSurveysFiltered(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            sID = merged_payload()['sID']
            minAge = merged_payload()['minAge']
            maxAge = merged_payload()['maxAge']
            filterGender = merged_payload()['filterGender']
            gender = merged_payload()['gender']
        except Exception as e:
            # print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not sID or not minAge or not maxAge or not filterGender:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            if filterGender == '1':
                cursor.execute(
                '''
                    select survey.*, COALESCE(t.vote_true, 0) as count_true ,  COALESCE(f.vote_false, 0) as count_false from survey left outer join 
                        (
                            select surveyID, count(answer) as vote_true from surveyVotes join users on users.userID = surveyVotes.userID
                            where answer = 1 and users.age < %(maxAge)s and users.age > %(minAge)s  group by surveyID
                        ) as t on t.surveyID = survey.surveyID
                    left outer join 
                        (
                            select surveyID, count(answer) as vote_false from surveyVotes join users on users.userID = surveyVotes.userID 
                            where answer = 0 and users.age < %(maxAge)s and users.age > %(minAge)s group by surveyID 
                        ) as f on f.surveyID = survey.surveyID
                    where survey.surveyID = %(sID)s
                '''
                ,{'sID':sID, 'maxAge':maxAge, 'minAge':minAge})
            else:
                cursor.execute(
                '''
                    select survey.*, COALESCE(t.vote_true, 0) as count_true ,  COALESCE(f.vote_false, 0) as count_false from survey left outer join 
                        (
                            select surveyID, count(answer) as vote_true from surveyVotes join users on users.userID = surveyVotes.userID
                            where answer = 1 and users.age < %(maxAge)s and users.age > %(minAge)s  and users.gender = %(gender)s
                            group by surveyID
                        ) as t on t.surveyID = survey.surveyID
                    left outer join 
                        (
                            select surveyID, count(answer) as vote_false from surveyVotes join users on users.userID = surveyVotes.userID 
                            where answer = 0 and users.age < %(maxAge)s and users.age > %(minAge)s  and users.gender = %(gender)s
                            group by surveyID
                        ) as f on f.surveyID = survey.surveyID
                    where survey.surveyID = %(sID)s
                '''
                ,{'sID':sID, 'maxAge':maxAge, 'minAge':minAge, 'gender':gender})
            
            res = cursor.fetchall()

            
        except Exception as e:
            # conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        
        conn.close()
        for idx, row in enumerate(res):
            created = res[idx].get("creationdate") or res[idx].get("creationDate") or ""
            ended = res[idx].get("enddate") or res[idx].get("endDate") or ""
            res[idx]["creationDate"] = str(created)
            res[idx]["endDate"] = str(ended)
        return  res, 200


def register_admin_survey_routes(api):
    api.add_resource(addSurvey, "/admin/addSurvey")
    api.add_resource(getSurveys, "/admin/getSurveys")
    api.add_resource(deleteSurvey, "/admin/deleteSurvey")
    api.add_resource(getSurveysFiltered, "/admin/getSurveysFiltered")
