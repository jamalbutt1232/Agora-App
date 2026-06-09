"""Admin API — users, suggestions, complaints."""
from io import BytesIO
import base64

from flask import request
from flask_restful import Resource
from PIL import Image

from logic.db import DB
from logic.jwt_auth import admin_token_required as token_required
from logic.s3_storage import public_object_url, s3_bucket_name, upload_file_to_s3
from logic.request_payload import merged_payload
from logic.sql_errors import log_handler_error

class getUserCount(Resource):
    method_decorators = [token_required]

    def post(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute('select verified, count(*) from users group by verified')
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500  
        results = cursor.fetchall()
        conn.close()
        return results, 200
class getSuggestions(Resource):
    method_decorators = [token_required]
    def post(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                '''
                select * from suggestions
                '''
            )
            results = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        conn.close()
        return results, 200

class deleteSuggestion(Resource):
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
        try:
            cursor.execute(
                '''
                delete from suggestions where suggestionID = %(sID)s
                '''
            , {'sID':sID})
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        conn.close()
        return {'rows affected': cursor.rowcount,
                'message': 'deleted'}, 200
class getComplaints(Resource):
    method_decorators = [token_required]
    def post(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                '''
                    select * from complaints join publicFigure on complaints.pfID = publicFigure.figureID
                '''
            )
            results = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        conn.close()
        return results, 200

class deleteComplaint(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            cID = merged_payload()['cID']
        except Exception as e:
            #print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not cID:
            return {'error': 'empty post variables'}, 400
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                '''
                delete from complaints where complaintID = %(cID)s
                '''
            , {'cID':cID})
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        conn.close()
        return {'rows affected': cursor.rowcount,
                'message': 'deleted'}, 200


def register_admin_moderation_routes(api):
    api.add_resource(getUserCount, "/admin/getUserCount")
    api.add_resource(getSuggestions, "/admin/getSuggestions")
    api.add_resource(deleteSuggestion, "/admin/deleteSuggestion")
    api.add_resource(getComplaints, "/admin/getComplaints")
    api.add_resource(deleteComplaint, "/admin/deleteComplaint")
