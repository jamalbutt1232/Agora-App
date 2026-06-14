"""Citizen user API — suggestions, complaints, stats."""
from io import BytesIO
import base64

from flask import request
from flask_restful import Resource
from PIL import Image

from logic.db import DB
from logic.jwt_auth import token_required, verify_ownership
from logic.s3_storage import public_object_url, s3_bucket_name, upload_file_to_s3
from logic.request_payload import merged_payload
from logic.sql_errors import log_handler_error

class suggestFigure(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            Fname = merged_payload()['name']
            pic = merged_payload()['picture']
            # data = merged_payload()['file']
            designation = merged_payload()['designation']
            cityID = merged_payload()['cityID']
        except Exception as e:
           # print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400

        if not Fname or not pic or not designation or not cityID:
            return {'error': 'empty post variables'}, 400
        
        im = Image.open(BytesIO(base64.b64decode(pic)))
        in_mem_file = BytesIO()
        im.save(in_mem_file, format=im.format)
        in_mem_file.seek(0)        
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        
        try:
            cursor.execute(
                '''
                insert into suggestions(PFname, picture, designation, cityID)
                values(%(pf)s, '', %(des)s, %(cityID)s)
                ''',
                {'pf':Fname, 'pic':pic, 'des':designation, 'cityID':cityID}
            )
            cursor.execute('SELECT LAST_INSERT_ID()')
            res = cursor.fetchall()
            insID = res[0]['LAST_INSERT_ID()']
            obj_key = f"suggestion-{insID}.png"
            print(upload_file_to_s3(in_mem_file, s3_bucket_name(), obj_key))
            cursor.execute(
                """
                update suggestions set picture = %(pic)s
                where suggestionID = %(sid)s
                """,
                {"pic": public_object_url(obj_key), "sid": insID},
            )
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        return {'message':'inserted'}, 200

class addComplaint(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            figureID = merged_payload()['figureID']
            userID = merged_payload()['userID']
            complaintText = merged_payload()['cText']
        except Exception as e:
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not figureID or not userID or not complaintText:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        
        try:
            cursor.execute(
                '''
                insert into complaints(pfID, userID, complaintText)
                values(%(figureID)s, %(userID)s, %(complaintText)s)
                ''', {'figureID': figureID, 'userID': userID,'complaintText': complaintText,}
            )
            conn.close()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        return {'message':'inserted'}, 200


class getDBstats(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            cityID = merged_payload()['cityID']
        except Exception as e:
            #print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not cityID:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        
        try:
            cursor.execute(
                """
                SELECT COUNT(DISTINCT bl.ballotID) AS count
                FROM ballotLocation bl
                INNER JOIN ballot b ON b.ballotID = bl.ballotID
                WHERE bl.cityID = %(cID)s
                  AND b.ballotKind = 'CONSULTATION'
                """,
                {"cID": cityID},
            )
            qCount_city = cursor.fetchall()[0]["count"]

            cursor.execute(
                """
                SELECT COUNT(*) AS count
                FROM ballot
                WHERE ballotKind = 'CONSULTATION'
                """
            )
            qCount_all = cursor.fetchall()[0]["count"]

            
            cursor.execute('''
                select count(*) as count from publicFigureVotes
                where DAY(voteTime)  = DAY(now())
                '''
            )
            dailyVotes = cursor.fetchall()[0]['count']

            cursor.execute('''             
                select count(figureID) as count from publicFigure
                '''
            )
            pfCount = cursor.fetchall()[0]['count']

            conn.close()

        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        return {'qCount_city': qCount_city, 'qCount_all':qCount_all, 'dailyVotes':dailyVotes, 'pfCount': pfCount}, 200


def register_user_engagement_routes(api):
    api.add_resource(suggestFigure, "/user/suggestFigure")
    api.add_resource(addComplaint, "/user/addComplaint")
    api.add_resource(getDBstats, "/user/getDBstats")
