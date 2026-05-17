from logic.userAuth import requestReset
from flask import Flask, request, jsonify, Response, json, Blueprint
from flask_restful import Api, Resource
from logic.flask_mysqlpool_compat import MySQLPool
from flask_bcrypt import Bcrypt
import jwt
from datetime import datetime
from functools import wraps
from random import randint, seed
from io import BytesIO
import base64
from PIL import Image
import boto3, botocore

app = Flask(__name__)
adminCoreBp = Blueprint('admin_core', __name__)
api = Api(adminCoreBp)

DB = MySQLPool(app)
 
s3 = boto3.client(
   "s3",
   aws_access_key_id= "AKIA3EUVFP64AXFDHZSJ",
   aws_secret_access_key= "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")
    
def upload_file_to_s3(file, bucket_name, filename, acl="public-read"):
    try:
        s3.upload_fileobj(
            file,
            bucket_name,
            filename,
            ExtraArgs={
                "ACL": acl,
                # "ContentType": file.content_type
            }
        )
    except Exception as e:
        # This is a catch all exception, edit this part to fit your needs.
        # print("Something Happened: ", e)
        return e
    
  
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if auth_header:
            auth_token = auth_header.split(" ")[1]
        else:
            auth_token = ''
        if not auth_token:
            return {'message': 'Token is missing'}, 403

        try:
            data = jwt.decode(auth_token, 'secret', algorithms=['HS256'])
            data['adminToken'] == True
        except Exception as e:
            # print(e)
            return {'message': 'Token is invalid'}, 403

        return f(*args, **kwargs)
    return decorated

class AddFigure(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            Fname = request.form['name']
            pic = request.form['picture']
            designation = request.form['designation']
            cityID = request.form['cityID']
        except Exception as e:
            # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400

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
            upload_file_to_s3(in_mem_file, 'voterapp-pictures', "PF-{}.png".format(pfID))
            cursor.execute('''update publicFigure set picture = "https://voterapp-pictures.s3.us-east-2.amazonaws.com/PF-{}.png"
                where figureID = {}
                 '''.format(pfID, pfID))
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500 
        conn.close() 
        return {'rows affected': cursor.rowcount,
                'message': 'added succesfully'}, 200
        
class addQuestion(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            cityID = request.form['cityID']
            qText = request.form['qText']
            # pic = request.form['picture']
            endDate = request.form['endDate']
            srbv = request.form['srbv']
            details = request.form['details']
            resultsPublic = request.form['resultsPublic']
        except Exception as e:
            # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not cityID or not qText or not endDate or not srbv or not resultsPublic or not details:
            return {'error': 'empty post variables'}, 400
        cityID = [int(x) for x in cityID.split(',')]
        # create connection
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        qID = 0
        # exec query
        try:
            qID = (cursor.callproc('addQuestion', [qText, 'null', endDate, resultsPublic, srbv, 1, details, qID]))['@_addQuestion_arg8']
            # print(qID)
            query = 'insert into questionPollLocations(questionPollID, cityID) values(%s, %s)'
            queryData = list([(qID, x) for x in cityID])
            cursor.executemany(query, queryData)
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500 
        conn.close() 
        return {'rows affected': cursor.rowcount,
                'message': 'added succesfully'}, 200

class getUserCount(Resource):
    method_decorators = [token_required]

    def post(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute('select verified, count(*) from users group by verified')
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500  
        results = cursor.fetchall()
        conn.close()
        return results, 200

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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()
        return results, 200

class getQuestions(Resource):
    method_decorators = [token_required]
    def post(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                '''
                select questionPoll.questionPollID, QuestionText, creationDate, endDate,
                 resultsPublic, seeResultsbeforeVoting, isActive, details from questionPoll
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

class getQuestionCities(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            qID = request.form['qID']
        except Exception as e:
            # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not qID:
            return {'error': 'empty post variables'}, 400
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:       
           for r in cursor.execute(
            '''   
                SET SESSION group_concat_max_len = 1000000;
                select questionPoll.questionPollID, QuestionText, creationDate, endDate, resultsPublic, seeResultsbeforeVoting, isActive, GROUP_CONCAT(cityID) as cities from questionPoll 
                join questionPollLocations on questionPoll.questionPollID = questionPollLocations.questionPollID
                where questionPoll.questionPollID = %(qID)s
                group by questionPoll.questionPollID
            ''', {'qID':qID}, multi=True): 
                if r.with_rows:
                    res = r.fetchall()
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        for idx, row in enumerate(res):
            res[idx]['creationDate'] = (str(res[idx]['creationDate']))
            res[idx]['endDate'] = (str(res[idx]['endDate']))
        conn.close()
        return res, 200   

class questionVotesFiltered(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            qID = request.form['qID']
            cityIDs = request.form['cityIDs']
            filterCity = request.form['filterCity']
            minAge = request.form['minAge']
            maxAge = request.form['maxAge']
            filterGender = request.form['filterGender']
            gender = request.form['gender']
        except Exception as e:
            # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not qID:
            return {'error': 'empty post variables'}, 400

        # create connection
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            res = cursor.callproc('filteredQuestionPollVotes', [qID, filterCity, cityIDs, minAge, maxAge, filterGender, gender])
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        for result in cursor.stored_results():
            res = result.fetchall()
        
        conn.close()
        return res, 200

class publicFigureDetail(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            pfID = request.form['pfID']
        except Exception as e:
           # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()
        for idx, row in enumerate(result):
            result[idx]['recordDate'] = (str(result[idx]['recordDate']))
        results2.append(result)
        return results2, 200

class publicFigureDetailFiltered(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            pfID = request.form['pfID']
            cityIDs = request.form['cityIDs']
            filterCity = request.form['filterCity']
            minAge = request.form['minAge']
            maxAge = request.form['maxAge']
            filterGender = request.form['filterGender']
            gender = request.form['gender']
        except Exception as e:
            #print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not pfID:
            return {'error': 'empty post variables'}, 400

        # create connection
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            res = cursor.callproc('filteredPublicFigureVotes', [pfID, filterCity, cityIDs, minAge, maxAge, filterGender, gender])
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()
        return results, 200

class deleteSuggestion(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            sID = request.form['sID']
        except Exception as e:
           # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()
        return {'rows affected': cursor.rowcount,
                'message': 'deleted'}, 200

class deletePublicFigure(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            pfID = request.form['pfID']
        except Exception as e:
            #print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()
        return {'rows affected': cursor.rowcount,
                'message': 'deleted'}, 200

class deleteQuestion(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            qID = request.form['qID']
        except Exception as e:
            #print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not questionVotesFiltered:
            return {'error': 'empty post variables'}, 400
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                '''
                delete from questionPoll where questionPollID = %(qID)s
                '''
            , {'qID':qID})
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()
        return results, 200

class deleteComplaint(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            cID = request.form['cID']
        except Exception as e:
            #print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()
        return {'rows affected': cursor.rowcount,
                'message': 'deleted'}, 200

class editPublicFigure(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            pfID = request.form['pfID']
            Fname = request.form['name']
            pic = request.form['picture']
            designation = request.form['designation']
            cityID = request.form['cityID']
            picUrl = int(request.form['isURL'])
        except Exception as e:
            #print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400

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
                upload_file_to_s3(in_mem_file, 'voterapp-pictures', "PF-{}.png".format(pfID))
                pic = "https://voterapp-pictures.s3.us-east-2.amazonaws.com/PF-{}.png".format(pfID)
            except Exception as e:
                conn.close()
                return {'error': 'SQL query fail', 'exception': str(e)}, 500 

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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500 
        conn.close() 
        return {'rows affected': cursor.rowcount,
                'message': 'added succesfully'}, 200


class mostLikedDisliked(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            limit = int(request.form['limit'])
        except Exception as e:
           # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400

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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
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


      
class addSurvey(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            # print(request.form)
            sText = request.form['sText']
            # pic = request.form['picture']
            endDate = request.form['endDate']
            srbv = request.form['srbv']
            details = request.form['details']
            resultsPublic = request.form['resultsPublic']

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
            sID = request.form['sID']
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
            sID = request.form['sID']
            minAge = request.form['minAge']
            maxAge = request.form['maxAge']
            filterGender = request.form['filterGender']
            gender = request.form['gender']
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

api.add_resource(AddFigure, '/admin/addFigure')
api.add_resource(addQuestion, '/admin/addQuestion')
api.add_resource(getUserCount, '/admin/getUserCount')
api.add_resource(getPublicFigures, '/admin/getPublicFigures')
api.add_resource(getQuestions, '/admin/getQuestions')
api.add_resource(publicFigureDetail, '/admin/getPublicFigureDetail')
api.add_resource(publicFigureDetailFiltered, '/admin/getPublicFigureDetailFiltered')
api.add_resource(getQuestionCities, '/admin/getQuestionCities')
api.add_resource(questionVotesFiltered, '/admin/questionVotesFiltered')
api.add_resource(getSuggestions, '/admin/getSuggestions')
api.add_resource(deleteSuggestion, '/admin/deleteSuggestion')
api.add_resource(deletePublicFigure, '/admin/deletePublicFigure')
api.add_resource(deleteQuestion, '/admin/deleteQuestion')
api.add_resource(getComplaints, '/admin/getComplaints')
api.add_resource(deleteComplaint, '/admin/deleteComplaint')
api.add_resource(editPublicFigure, '/admin/editFigure')
api.add_resource(mostLikedDisliked, '/admin/mostLikedDisliked')

api.add_resource(addSurvey, '/admin/addSurvey')
api.add_resource(getSurveys, '/admin/getSurveys')
api.add_resource(deleteSurvey, '/admin/deleteSurvey')
api.add_resource(getSurveysFiltered, '/admin/getSurveysFiltered')

