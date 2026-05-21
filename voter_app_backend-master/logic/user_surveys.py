"""Citizen user API — surveys."""
from flask_restful import Resource

from logic.db import DB
from logic.jwt_auth import token_required
from logic.request_payload import merged_payload

class getSurveys(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            userID = merged_payload()['userID']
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
            sID = merged_payload()['sID']
            userID = merged_payload()['userID']
            vote = merged_payload()['vote']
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


def register_user_survey_routes(api):
    api.add_resource(getSurveys, "/user/getSurveys")
    api.add_resource(voteOnSurvey, "/user/voteOnSurvey")
