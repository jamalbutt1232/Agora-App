"""Admin API — surveys."""
from io import BytesIO
import base64

from flask import request
from flask_restful import Resource
from PIL import Image

from logic.db import DB
from logic.jwt_auth import admin_token_required as token_required
from logic.s3_storage import public_object_url, s3_bucket_name, upload_file_to_s3
from logic.request_payload import merged_payload

class addSurvey(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            # print(merged_payload())
            sText = merged_payload()['sText']
            # pic = merged_payload()['picture']
            endDate = merged_payload()['endDate']
            srbv = merged_payload()['srbv']
            details = merged_payload()['details']
            resultsPublic = merged_payload()['resultsPublic']

        except Exception as e:
            #print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not sText  or not endDate or not srbv or not resultsPublic or not details:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        q = '''insert into survey(surveyText, endDate, resultsPublic, seeResultsBeforeVoting, isActive, details)
        values (%(sText)s, %(endDate)s, %(resultsPublic)s, %(seeResultsBeforeVoting)s, True, %(details)s);'''

        rowsAffected=0
        try:
            cursor.execute(q, {'sText' : sText, 'endDate':endDate, 'resultsPublic':resultsPublic, 'seeResultsBeforeVoting':srbv, 'details':details})
            rowsAffected = cursor.rowcount
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500 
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
                '''
                 select survey.*, COALESCE(t.vote_true, 0) as count_true ,  COALESCE(f.vote_false, 0) as count_false from survey left outer join 
                    (
                        select surveyID, count(answer) as vote_true from surveyVotes where answer = 1 group by surveyID
                    ) as t on t.surveyID = survey.surveyID
                left outer join 
                    (
                        select surveyID, count(answer) as vote_false from surveyVotes where answer = 0 group by surveyID
                    ) as f on f.surveyID = survey.surveyID
                '''
            )
            res = cursor.fetchall()
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()
        for idx, row in enumerate(res):
            res[idx]['creationDate'] = (str(res[idx]['creationDate']))
            res[idx]['endDate'] = (str(res[idx]['endDate']))
        return res, 200


class deleteSurvey(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            sID = merged_payload()['sID']
        except Exception as e:
           # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not sID:
            return {'error': 'empty post variables'}, 400
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        rc=0
        try:
            cursor.execute(
                '''
                delete from survey where surveyID = %(sID)s
                '''
            , {'sID':sID})
            rc=cursor.rowcount
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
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
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        
        conn.close()
        for idx, row in enumerate(res):
            res[idx]['creationDate'] = (str(res[idx]['creationDate']))
            res[idx]['endDate'] = (str(res[idx]['endDate']))
        return  res, 200


def register_admin_survey_routes(api):
    api.add_resource(addSurvey, "/admin/addSurvey")
    api.add_resource(getSurveys, "/admin/getSurveys")
    api.add_resource(deleteSurvey, "/admin/deleteSurvey")
    api.add_resource(getSurveysFiltered, "/admin/getSurveysFiltered")
