from flask import Flask, request, jsonify, Response, json, Blueprint
from flask_restful import Api, Resource
from logic.flask_mysqlpool_compat import MySQLPool
from flask_bcrypt import Bcrypt
import jwt
from datetime import datetime
from functools import wraps
from random import randint, seed
import sys
from io import BytesIO
import base64
from PIL import Image
import boto3, botocore
import stripe

app = Flask(__name__)
userCoreBp = Blueprint('user_core', __name__)
api = Api(userCoreBp)

DB = MySQLPool(app)
stripe.api_key = "sk_test_51JdsA7JdKcC0qUEW3DlaSMPRGPfDaugF1gY8atmKxzQewy6thhaab0oWF8c6ul6BHpUFUkWtWBaDMBP6jtpOaiaT00VCEXdtBq"
    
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
        #print("Something Happened: ", e)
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
            # return data
        except Exception as e:
            #print(e)
            return {'message': 'Token is invalid'}, 403

        return f(*args, **kwargs)
    return decorated

def verify_ownership(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
       
       
        try:
            auth_token = auth_header.split(" ")[1]
            tokenuserID = int(
                jwt.decode(auth_token, 'secret', algorithms=['HS256'])['userID'])
            userID = int(request.form['userID'])
            assert(tokenuserID == userID)
        except Exception as e:
            return {'message': 'Token is invalid'}, 403
        return f(*args, **kwargs)
    return decorated

class getPublicFigure(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            userID = request.form['userID']
        except Exception as e:
            #print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not userID:
            return {'error': 'empty post variables'}, 400
        query = '''
            select publicFigure.figureID, PFname, picture, designation, answer, cityID, isGoldenvote from publicFigure
            left join (select * from publicFigureVotes where userID =  %(userID)s) as tt on publicFigure.figureID = tt.figureID
        '''
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(query, {'userID':userID})
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        ret = (cursor.fetchall())
        for idx, row in enumerate(ret):
            ret[idx]['isLiked'] = row['answer'] == True
            ret[idx]['isDisliked'] = row['answer'] == False
        conn.close()
        return ret, 200

# class voteOnPublicFigure(Resource):
#     method_decorators = [token_required]
#     def post(self):
#         try:
#             pfID = request.form['figureID']
#             userID = request.form['userID']
#             vote = request.form['vote']
#             goldenVote = request.form['goldenVote']
#         except Exception as e:
#             #print(e)
#             return {'error': 'incorrect post variables', 'exception': str(e)}, 400
#         if not pfID or not userID or not vote:
#             return {'error': 'empty post variables'}, 400
#         if vote == '0':
#             vote = False
#         elif vote == '1':
#             vote = True

#         conn = DB.connection.get_connection()
#         cursor = conn.cursor(dictionary=True)
#         try:
#             res = 0
#             res = (cursor.callproc('addVote', [userID, pfID, vote, goldenVote, res]))[
#                 '@_addVote_arg5']
#            # print(res)
#             conn.close()
#         except Exception as e:
#             conn.close()
#             return {'error': 'SQL query fail', 'exception': str(e)}, 500
#        # print(res)
#         if res == -1:
#             return {'error': 'user out of daily votes'}
#         elif res == -2:
#             return {'error': 'vote already exists'}
#         elif res == -3:
#             return {'error': 'Golden vote already casted'}    
#         else:
#             return {'votes remaining': res, 'message': 'vote casted'}

class voteOnPublicFigure(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            pfID = request.form['figureID']
            userID = request.form['userID']
            vote = request.form['vote']
            goldenVote = request.form['goldenVote']
        except Exception as e:
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400

        if pfID is None or userID is None or vote is None or goldenVote is None:
            return {'error': 'empty post variables'}, 400

        if str(pfID).strip() == '' or str(userID).strip() == '' or str(vote).strip() == '' or str(goldenVote).strip() == '':
            return {'error': 'empty post variables'}, 400

        try:
            userID = int(userID)
            pfID = int(pfID)
            vote = int(vote)
            goldenVote = int(goldenVote)
        except Exception as e:
            return {'error': 'invalid post variables', 'exception': str(e)}, 400

        if vote not in [0, 1]:
            return {'error': 'invalid vote value'}, 400

        if goldenVote not in [0, 1]:
            return {'error': 'invalid goldenVote value'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        try:
            cursor.execute("SET @stat = 0")

            cursor.execute(
                """
                CALL addVote(
                    %(userID)s,
                    %(figureID)s,
                    %(vote)s,
                    %(goldenVote)s,
                    @stat
                )
                """,
                {
                    'userID': userID,
                    'figureID': pfID,
                    'vote': vote,
                    'goldenVote': goldenVote,
                }
            )

            cursor.execute("SELECT @stat AS stat")
            stat_row = cursor.fetchone()

            if isinstance(stat_row, dict):
                res = stat_row['stat']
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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500

        if res == -1:
            return {'error': 'user out of daily votes'}, 400

        elif res == -2:
            return {'error': 'vote already exists'}, 400

        elif res == -3:
            return {'error': 'Golden vote already casted'}, 400

        else:
            return {
                'votes remaining': res,
                'message': 'vote casted'
            }, 200

class getAllQuestions(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            userID = request.form['userID']
        except Exception as e:
            #print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not userID:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                '''
               select questionPoll.questionPollID, QuestionText, picture, creationdate, endDate, answer, details, users.cityID from questionPoll
                left join (select * from questionPollVotes where userID = %(userID)s) as tt on questionPoll.questionPollID = tt.questionPollID
                inner join questionPollLocations on questionPoll.questionPollID = questionPollLocations.questionPollID
                join users on users.cityID = questionPollLocations.cityID
                where users.userID = %(userID)s
                ''', {'userID':userID})
            res = cursor.fetchall()
            conn.close()
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        for idx, p in enumerate(res):
            #print(idx)
            res[idx]['creationdate'] = (str(res[idx]['creationdate']))
            res[idx]['endDate'] = (str(res[idx]['endDate']))

        return res, 200

class getQuestionByCity(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            cityID = request.form['cityID']
            # userID = request.form['userID']
        except Exception as e:
           # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not cityID:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                '''
                select questionPoll.questionPollID, QuestionText, picture, creationdate, details, endDate from questionPoll
                join questionPollLocations on questionPoll.questionPollID = questionPollLocations.questionPollID
                where cityID = {} and isActive = 1
                '''.format(cityID)
            )
            res = cursor.fetchall()
            conn.close()
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        
        for idx, row in enumerate(res):
            res[idx]['creationdate'] = (str(res[idx]['creationdate']))
            res[idx]['endDate'] = (str(res[idx]['endDate']))

        return res, 200

class voteOnQuestion(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            qID = request.form['questionID']
            userID = request.form['userID']
            vote = request.form['vote']
        except Exception as e:
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400

        if qID is None or userID is None or vote is None:
            return {'error': 'empty post variables'}, 400

        if str(qID).strip() == '' or str(userID).strip() == '' or str(vote).strip() == '':
            return {'error': 'empty post variables'}, 400

        try:
            qID = int(qID)
            userID = int(userID)
            vote = int(vote)
        except Exception as e:
            return {'error': 'invalid post variables', 'exception': str(e)}, 400

        if vote not in [0, 1]:
            return {'error': 'invalid vote value'}, 400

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
                    'userID': userID,
                    'questionID': qID,
                    'vote': vote,
                }
            )

            cursor.execute("SELECT @stat AS stat")
            stat_row = cursor.fetchone()

            if isinstance(stat_row, dict):
                res = stat_row['stat']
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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500

        if res == -1:
            return {'error': 'quiz expired or not active'}, 400

        elif res == -2:
            return {'error': 'vote already exists'}, 400

        else:
            return {'message': 'vote casted'}, 200

class getPublicFigureVotes(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            figureID = request.form['figureID']
        except Exception as e:
           # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not figureID:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        
        try:
            cursor.execute(
                '''
                select answer, count(*) as frequency from publicFigureVotes
                where figureID = %(figureID)s
                                group by answer
                ''', {'figureID': figureID}
            )
            res = cursor.fetchall()
            conn.close()
        except Exception as e:     
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        return res, 200

class getQuestionVotes(Resource):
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
            cursor.execute(
                '''
                select answer, count(*) as frequency from questionPollVotes
                where questionPollID = %(qID)s
                                group by answer
                ''', {'qID': qID}
            )
            res = cursor.fetchall()
            conn.close()
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        return res, 200

class getPublicFigureTrend(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            figureID = request.form['figureID']
        except Exception as e:
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not figureID:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        # query = 'select * from voteHistory where figureID = %(figureID)s'
        try:
            cursor.execute(
    '''
    SELECT figureID, answer, frequency, recordDate
    FROM voteHistory
    WHERE figureID = %(fID)s

    UNION ALL

    SELECT figureID, answer, frequency, recordDate
    FROM totalVotes
    WHERE figureID = %(fID)s
    AND recordDate = CURDATE()

    ORDER BY recordDate ASC
    ''',
    {'fID': figureID}
)
            ret = (cursor.fetchall())
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()
        for idx, row in enumerate(ret):
            ret[idx]['recordDate'] = (str(ret[idx]['recordDate']))
        return ret, 200

class suggestFigure(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            Fname = request.form['name']
            pic = request.form['picture']
            # data = request.form['file']
            designation = request.form['designation']
            cityID = request.form['cityID']
        except Exception as e:
           # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400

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
            print(upload_file_to_s3(in_mem_file, "voterapp-pictures", "suggestion-{}.png".format(insID)))
            cursor.execute('''update suggestions set picture = "https://voterapp-pictures.s3.us-east-2.amazonaws.com/suggestion-{}.png"
                where suggestionID = {}
                 '''.format(insID, insID))
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        return {'message':'inserted'}, 200

class addComplaint(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            figureID = request.form['figureID']
            userID = request.form['userID']
            complaintText = request.form['cText']
        except Exception as e:
            print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        return {'message':'inserted'}, 200


class getDBstats(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            cityID = request.form['cityID']
        except Exception as e:
            #print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not cityID:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        
        try:
            cursor.execute('''
                select count(questionPollID) as count from questionPollLocations
                where cityID = %(cID)s
                ''',
                {'cID':cityID}
            )
            qCount_city = cursor.fetchall()[0]['count']

            cursor.execute('''
                select count(questionPollID) as count from questionPoll
                '''
            )
            qCount_all = cursor.fetchall()[0]['count']

            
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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        return {'qCount_city': qCount_city, 'qCount_all':qCount_all, 'dailyVotes':dailyVotes, 'pfCount': pfCount}, 200


class questionsInCityCount(Resource):
    method_decorators = [token_required]
    def post(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        
        try:
            cursor.execute('''
                select cityID, count(questionPollID) as count from questionPollLocations
                group by cityID
                '''
            )
            ret = cursor.fetchall()

            conn.close()
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        return ret, 200

class addFavouritePublicFigure(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            pfID = request.form['pfID']
            UsID = request.form['userID']
        except Exception as e:
           # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not pfID or not UsID:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)        
        try:
            cursor.execute('''
                insert into publicFigureFavourites(userID, figureID)
                values (%(UsID)s, %(fID)s)
                ''',
                {'UsID':UsID, 'fID': pfID}
            )
            conn.close()

        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        return {'message':'inserted'}, 200


class removeFavouritePublicFigure(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            pfID = request.form['pfID']
            UsID = request.form['userID']
        except Exception as e:
           # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not pfID or not UsID:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)        
        try:
            cursor.execute('''
                delete from publicFigureFavourites
                where userID = %(UsID)s and figureID = %(fID)s
                ''',
                {'UsID':UsID, 'fID': pfID}
            )
            conn.close()

        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        return {'message':'inserted'}, 200

class getFavPublicFigure(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            userID = request.form['userID']
        except Exception as e:
           # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not userID:
            return {'error': 'empty post variables'}, 400
        query = '''      
                select publicFigure.figureID, PFname, picture, designation, answer, cityID, isGoldenVote from publicFigure
                left join (select * from publicFigureVotes where userID = %(userID)s) as tt on publicFigure.figureID = tt.figureID
                where publicFigure.figureID in (select figureID from publicFigureFavourites where userID = %(userID)s)
        '''
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(query, {'userID':userID})
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        ret = (cursor.fetchall())
        for idx, row in enumerate(ret):
            ret[idx]['isLiked'] = row['answer'] == True
            ret[idx]['isDisliked'] = row['answer'] == False
        conn.close()
        return ret, 200

class mostGoldenLikes(Resource):
    method_decorators = [token_required]
    def post(self):
       

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        
        try:
            cursor.execute('''
                select publicFigure.* , count(publicFigureVotes.figureID) as freq from publicFigureVotes
                join publicFigure on publicFigure.figureID = publicFigureVotes.figureID
                where isGoldenvote = 1
                group by publicFigureVotes.figureID
                order by freq desc
                limit 1
                ''')
            ret = cursor.fetchall()
            conn.close()

        except Exception as e:
            conn.close()
            return {'erqCount_cityror': 'SQL query fail', 'exception': str(e)}, 500
        return ret, 200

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



class likesDislikesRanking(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            pfID = int(request.form['pfID'])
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
                select * from (
                    select publicFigureVotes.figureID, RANK() OVER (order by sum(answer) desc) as ranking from publicFigureVotes 
                    join publicFigure on publicFigureVotes.figureID = publicFigure.figureID
                    group by publicFigureVotes.figureID
                ) as t1
                where figureID = %(pfID)s
            ''', {'pfID':pfID})
            results = cursor.fetchall() 
            cursor.execute(
                '''             
                select * from (
                    select publicFigureVotes.figureID, RANK() OVER (order by (count(userID) - sum(answer)) desc) as ranking from publicFigureVotes
                    join publicFigure on publicFigureVotes.figureID = publicFigure.figureID
                    group by publicFigureVotes.figureID
                ) as t1
                where figureID = %(pfID)s
                ''', {'pfID':pfID})
            results2 = cursor.fetchall()

        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()
      #  print(results)
       # print(results2)

        return [results, results2], 200


class getNotvotedThisWeek(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            pfID = int(request.form['userID'])
        except Exception as e:
           # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400

        if not pfID:
            return {'error': 'empty post variables'}, 400
        
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute('''
            select  publicFigure.figureID, PFname, picture, designation, answer, cityID, isGoldenvote from publicFigureVotingHistory 
            join publicFigure on publicFigureVotingHistory.figureID = publicFigure.figureID
            where publicFigureVotingHistory.userID = %(pfID)s and publicFigureVotingHistory.voteTime < NOW() - interval 7 day
            and publicFigureVotingHistory.figureID not in
            (
            select figureID from publicFigureVotes
            where userID =%(pfID)s 
            );
            ''', {'pfID' : pfID})
            results = cursor.fetchall()
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()

        return results

class getPublicFigureDetail(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            pfID = int(request.form['pfID'])
        except Exception as e:
            #print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400

        if not pfID:
            return {'error': 'empty post variables'}, 400
        
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute('''
            select  publicFigure.figureID, PFname, picture, designation, cityID from publicFigure 
            where publicFigure.figureID =%(pfID)s 
            ;
            ''', {'pfID' : pfID})
            results = cursor.fetchall()
           # print(results)
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()
        return results


class getVotedThisWeekPublicFigure(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            userID = request.form['userID']
        except Exception as e:
          # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not userID:
            return {'error': 'empty post variables'}, 400
        query = '''
            select publicFigure.figureID, PFname, picture, designation, answer, cityID, isGoldenvote from publicFigure
            join (select * from publicFigureVotes where userID = %(userID)s) as tt on publicFigure.figureID = tt.figureID
        '''
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(query, {'userID':userID})
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        ret = (cursor.fetchall())
        for idx, row in enumerate(ret):
            ret[idx]['isLiked'] = row['answer'] == True
            ret[idx]['isDisliked'] = row['answer'] == False
        conn.close()
        return ret, 200



class changeDetails(Resource):
    method_decorators=[token_required]
    def post(self):
        try:
            uName = request.form['uName']
            email = request.form['email']
            gender = request.form['gender']
            cID = request.form['cID']
            age = request.form['age']
        except Exception as e:
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400

        if not uName or not email or not gender or not age or not cID:
            return {'error': 'empty post variables'}, 400

        # create connection
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        
        query = '''
            update users set Uname=%(uname)s, gender=%(gender)s, age=%(age)s, cityID=%(cID)s where email = %(email)s
             '''

        try:
            cursor.execute(query, ({'uname':uName, 'gender':gender, 'age':age, 'cID':cID, 'email':email}))
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        
        conn.close()
        return 200

class getSurveys(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            userID = request.form['userID']
        except Exception as e:
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400

        if not userID:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        try:
            cursor.execute(
                '''
                SELECT
                    s.*,
                    COALESCE(t.vote_true, 0) AS count_true,
                    COALESCE(f.vote_false, 0) AS count_false,
                    CASE WHEN u.userID IS NOT NULL THEN 1 ELSE 0 END AS user_has_voted
                FROM survey s
                LEFT JOIN (
                    SELECT surveyID, COUNT(*) AS vote_true
                    FROM surveyVotes
                    WHERE answer = 1
                    GROUP BY surveyID
                ) AS t ON t.surveyID = s.surveyID
                LEFT JOIN (
                    SELECT surveyID, COUNT(*) AS vote_false
                    FROM surveyVotes
                    WHERE answer = 0
                    GROUP BY surveyID
                ) AS f ON f.surveyID = s.surveyID
                LEFT JOIN (
                    SELECT userID, surveyID
                    FROM surveyVotes
                    WHERE userID = %(userid)s
                ) AS u ON u.surveyID = s.surveyID
                ORDER BY s.creationDate DESC
                ''',
                {'userid': userID}
            )

            res = cursor.fetchall()
            conn.close()

        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500

        for idx, row in enumerate(res):
            res[idx]['creationDate'] = str(res[idx]['creationDate'])
            res[idx]['endDate'] = str(res[idx]['endDate'])

            results_public = row.get('resultsPublic')
            see_before_voting = row.get('seeResultsBeforeVoting')
            user_has_voted = row.get('user_has_voted')

            if results_public == 0 or (user_has_voted == 0 and see_before_voting == 1):
                res[idx]['count_true'] = 'hidden'
                res[idx]['count_false'] = 'hidden'

        return res, 200

class voteOnSurvey(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            sID = request.form['sID']
            userID = request.form['userID']
            vote = request.form['vote']
        except Exception as e:
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400

        if sID is None or userID is None or vote is None:
            return {'error': 'empty post variables'}, 400

        if str(sID).strip() == '' or str(userID).strip() == '' or str(vote).strip() == '':
            return {'error': 'empty post variables'}, 400

        try:
            sID = int(sID)
            userID = int(userID)
            vote = int(vote)
        except Exception as e:
            return {'error': 'invalid post variables', 'exception': str(e)}, 400

        if vote not in [0, 1]:
            return {'error': 'invalid vote value'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        try:
            cursor.execute("SET @stat = 0")

            cursor.execute(
                """
                CALL voteSurvey(
                    %(userID)s,
                    %(sID)s,
                    %(vote)s,
                    @stat
                )
                """,
                {
                    'userID': userID,
                    'sID': sID,
                    'vote': vote,
                }
            )

            cursor.execute("SELECT @stat AS stat")
            stat_row = cursor.fetchone()

            if isinstance(stat_row, dict):
                res = stat_row['stat']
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
            return {'error': 'SQL query fail', 'exception': str(e)}, 500

        if res == -1:
            return {'error': 'quiz expired or not active'}, 400

        elif res == -2:
            return {'error': 'vote already exists'}, 400

        else:
            return {'message': 'vote casted'}, 200

class getSubscriptions(Resource):
    method_decorators = [token_required]
    def post(self):
        try:
            userID = request.form['userID']
        except Exception as e:
           # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not userID:
            return {'error': 'empty post  variables'}, 400
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute('(select * from premiumSubscription where userID = %(userID)s and subscriptionStatus <> "canceled")', 
                {'userID' : userID})
            ret = (cursor.fetchall())
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()
        for idx, row in enumerate(ret):
            ret[idx]['subscriptionStart'] = (str(ret[idx]['subscriptionStart']))
            ret[idx]['subscriptionEnd'] = (str(ret[idx]['subscriptionEnd']))
        if len(ret) > 0:
            return ret[0], 200
        return {'message': 'No subscriptions found'}, 200

class cancelSubscription(Resource):
    method_decorators = [token_required, verify_ownership]
    def post(self):
        try:
            userID = request.form['userID']
            subscriptionID = request.form['subscriptionID']
        except Exception as e:
           # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not userID:
            return {'error': 'empty post  variables'}, 400
        
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute('(select * from premiumSubscription where userID = %(userID)s and subscriptionID = %(subscriptionID)s and subscriptionStatus <> "canceled")', 
                {'userID' : userID, 'subscriptionID':subscriptionID})
            ret = (cursor.fetchall())
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        if len(ret) != 1:
            return {'error':'subscription not found'}

        try:
            stripe.Subscription.delete(
            subscriptionID,
            )
        except Exception as e:
            conn.close()
            return {'error':'subscription not found'}

        try:
            ret = cursor.execute('update premiumSubscription set subscriptionStatus = "canceled" where userID = %(userID)s and subscriptionID = %(subscriptionID)s', 
                {'userID' : userID, 'subscriptionID':subscriptionID})
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        return {'message':'Deleted subscription', 'rowseffected':ret}, 200


        
        
        



api.add_resource(getPublicFigure, '/user/getPublicFigures')
api.add_resource(voteOnPublicFigure, '/user/voteOnPublicFigure')
api.add_resource(getAllQuestions, '/user/getAllQuestions')
api.add_resource(getQuestionByCity, '/user/getQuestionByCity')
api.add_resource(voteOnQuestion, '/user/voteOnQuestion')
api.add_resource(getPublicFigureVotes, '/user/getPublicFigureVotes')
api.add_resource(getQuestionVotes, '/user/getQuestionVotes')
api.add_resource(suggestFigure, '/user/suggestFigure')
api.add_resource(addComplaint, '/user/addComplaint')
api.add_resource(getDBstats, '/user/getDBstats')
api.add_resource(questionsInCityCount, '/user/questionsInCityCount')
api.add_resource(addFavouritePublicFigure, '/user/addFavouritePublicFigure')
api.add_resource(removeFavouritePublicFigure, '/user/removeFavouritePublicFigure')
api.add_resource(getFavPublicFigure, '/user/getFavPublicFigure')
api.add_resource(getPublicFigureTrend, '/user/getPublicFigureTrend')
api.add_resource(mostGoldenLikes, '/user/mostGoldenLikes')
api.add_resource(mostLikedDisliked, '/user/mostLikedDisliked')
api.add_resource(likesDislikesRanking, '/user/likesDislikesRanking')
api.add_resource(getNotvotedThisWeek, '/user/getNotvotedThisWeek')
api.add_resource(getPublicFigureDetail, '/user/getPublicFigure')
api.add_resource(getVotedThisWeekPublicFigure, '/user/getVotedThisWeekPublicFigure')
api.add_resource(changeDetails, '/user/changeDetails')

api.add_resource(getSurveys, '/user/getSurveys')
api.add_resource(voteOnSurvey, '/user/voteOnSurvey')
api.add_resource(getSubscriptions, '/user/getSubscriptions')
api.add_resource(cancelSubscription, '/user/cancelSubscription')
