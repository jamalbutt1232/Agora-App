"""Admin API — public figures."""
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
from logic.sql_errors import log_handler_error

class AddFigure(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            Fname = merged_payload()['name']
            pic = merged_payload()['picture']
            designation = merged_payload()['designation']
            cityID = merged_payload()['cityID']
        except Exception as e:
            # print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400

        if not cityID or not Fname or not pic or not designation:
            return {'error': 'empty post variables'}, 400
        
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        pfID = -1
        im = Image.open(BytesIO(base64.b64decode(pic)))
        in_mem_file = BytesIO()
        im.save(in_mem_file, format=im.format)
        in_mem_file.seek(0)        

        try:
            pfID = (cursor.callproc('addFigure', [Fname, ' ', designation, cityID, pfID]))['@_addFigure_arg5']
            obj_key = f"PF-{pfID}.png"
            upload_file_to_s3(in_mem_file, s3_bucket_name(), obj_key)
            cursor.execute(
                """
                update publicFigure set picture = %(pic)s where figureID = %(fid)s
                """,
                {"pic": public_object_url(obj_key), "fid": pfID},
            )
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500 
        conn.close() 
        return {'rows affected': cursor.rowcount,
                'message': 'added succesfully'}, 200
        
class getPublicFigures(Resource):
    method_decorators = [token_required]
    def post(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                '''
                select figureID, PFname from publicFigure
                '''
            )
            results = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        conn.close()
        return results, 200
class publicFigureDetail(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            pfID = merged_payload()['pfID']
        except Exception as e:
           # print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not pfID:
            return {'error': 'empty post variables'}, 400

        # create connection
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute('(select * from voteHistory where figureID = %(fID)s) union all (select * from totalVotes where figureID = %(fID)s and Day(recordDate) = DAY(now()))', 
                {'fID' : pfID})
            result = cursor.fetchall()
            cursor.execute(
                '''                   
                    select publicFigure.figureID, PFname, picture, designation, cityID
                    from publicFigure
                    where publicFigure.figureID = %(fID)s
                ''', {'fID' : pfID})  
            results2 = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        conn.close()
        for idx, row in enumerate(result):
            result[idx]['recordDate'] = (str(result[idx]['recordDate']))
        results2.append(result)
        return results2, 200

class publicFigureDetailFiltered(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            pfID = merged_payload()['pfID']
            cityIDs = merged_payload()['cityIDs']
            filterCity = merged_payload()['filterCity']
            minAge = merged_payload()['minAge']
            maxAge = merged_payload()['maxAge']
            filterGender = merged_payload()['filterGender']
            gender = merged_payload()['gender']
        except Exception as e:
            #print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not pfID:
            return {'error': 'empty post variables'}, 400

        city_ids_norm = validate_city_ids_csv(str(cityIDs or ""))
        if city_ids_norm is None:
            return {"error": "invalid cityIDs"}, 400

        # create connection
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            res = cursor.callproc(
                "filteredPublicFigureVotes",
                [pfID, filterCity, city_ids_norm, minAge, maxAge, filterGender, gender],
            )
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        for result in cursor.stored_results():
            res = result.fetchall()
        
        try:
            cursor = conn.cursor(dictionary=True)
            cursor.execute('''select count(userID) as goldenFreq from publicFigureVotes
                    where figureID = %(fID)s and isGoldenvote = 1  
                    group by figureID    
                    ''', {'fID' : pfID})
            res2 = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        conn.close()
        # res[0].append(res2[0]['goldenFreq'])
        # res[1].append(0)
        #print(res)
        if len(res2) > 0:
            res.append(res2[0]['goldenFreq'])
        else:
            res.append(0)

        #print(type(res))
        return res, 200
class deletePublicFigure(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            pfID = merged_payload()['pfID']
        except Exception as e:
            #print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not pfID:
            return {'error': 'empty post variables'}, 400
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                '''
                delete from publicFigure where figureID = %(pfID)s
                '''
            , {'pfID':pfID})
        except Exception as e:
            conn.close()
class editPublicFigure(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            pfID = merged_payload()['pfID']
            Fname = merged_payload()['name']
            pic = merged_payload()['picture']
            designation = merged_payload()['designation']
            cityID = merged_payload()['cityID']
            picUrl = int(merged_payload()['isURL'])
        except Exception as e:
            #print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400

        if not cityID or not Fname or not pic or not designation or not pfID:
            return {'error': 'empty post variables'}, 400
        

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        
        if picUrl == False:
            im = Image.open(BytesIO(base64.b64decode(pic)))
            in_mem_file = BytesIO()
            im.save(in_mem_file, format=im.format)
            in_mem_file.seek(0)    

            try:
                obj_key = f"PF-{pfID}.png"
                upload_file_to_s3(in_mem_file, s3_bucket_name(), obj_key)
                pic = public_object_url(obj_key)
            except Exception as e:
                conn.close()
                log_handler_error(e)
                return {'error': 'SQL query fail'}, 500 

        try:
            #print(Fname, pic, designation, cityID, pfID)
            cursor.execute(
                '''                
                    update publicFigure 
                    set PFname = %(Fname)s, picture = %(pic)s, designation = %(designation)s, cityID = %(cityID)s
                    where figureID = %(pfID)s
                ''', {'Fname': Fname, 'pic':pic, 'designation':designation, 'cityID':cityID, 'pfID':pfID}
            )
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500 
        conn.close() 
        return {'rows affected': cursor.rowcount,
                'message': 'added succesfully'}, 200


class mostLikedDisliked(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            limit = int(merged_payload()['limit'])
        except Exception as e:
           # print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400

        if not limit:
            return {'error': 'empty post variables'}, 400
        
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                '''             
                select publicFigureVotes.figureID, PFname, picture, sum(answer) as likes from publicFigureVotes join publicFigure on publicFigureVotes.figureID = publicFigure.figureID
                group by publicFigureVotes.figureID order by likes desc
                limit %(limit)s
            ''', {'limit':limit})
            results = cursor.fetchall() 
            cursor.execute(
                '''             
                select publicFigureVotes.figureID, PFname, picture, count(userID) - sum(answer) as dislikes from publicFigureVotes
                join publicFigure on publicFigureVotes.figureID = publicFigure.figureID
                group by publicFigureVotes.figureID order by dislikes desc
                limit %(limit)s
                ''', {'limit':limit})
            results2 = cursor.fetchall()

        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        conn.close()
        for i in range(0, limit, 1):
            try:
                for idx, a in enumerate(results):
                    results[idx]['likes'] = int(results[idx]['likes'])
                for idx, a in enumerate(results2):
                    results2[idx]['dislikes'] = int(results2[idx]['dislikes'])
            except Exception as e:
                return({'error':'invalid selection range. Not enough data'})
        return [results, results2], 200


def register_admin_figure_routes(api):
    api.add_resource(AddFigure, "/admin/addFigure")
    api.add_resource(getPublicFigures, "/admin/getPublicFigures")
    api.add_resource(publicFigureDetail, "/admin/getPublicFigureDetail")
    api.add_resource(publicFigureDetailFiltered, "/admin/getPublicFigureDetailFiltered")
    api.add_resource(deletePublicFigure, "/admin/deletePublicFigure")
    api.add_resource(editPublicFigure, "/admin/editFigure")
    api.add_resource(mostLikedDisliked, "/admin/mostLikedDisliked")

