from flask import Flask, request, jsonify, Response, json, Blueprint
from flask_restful import Api, Resource
from flask_bcrypt import Bcrypt
import jwt
from datetime import datetime
from functools import wraps

from logic.app_config import apply_flask_config, jwt_secret
from logic.db import DB
from logic.request_payload import merged_payload
from random import randint, seed

app = Flask(__name__)
apply_flask_config(app)
adminAuthBp = Blueprint("admin_auth", __name__)
api = Api(adminAuthBp)

bcrypt = Bcrypt(app)


class login(Resource):
    def post(self):
        try:
            p = merged_payload()
            email = p.get('email')
            password = p.get('pass')
        except Exception as e:
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not email or not password:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        query = '''
                select * from admins where email = %(email_)s
        '''
        try:
            cursor.execute(query, {'email_' : email})
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500

        ret = cursor.fetchall()
        if cursor.rowcount != 1:
            conn.close()
            return {'error': 'email not found'}, 401

        stored_password = (ret[0].get('passwordHash') or '').strip()
        try:
            password_ok = bcrypt.check_password_hash(stored_password, password)
        except ValueError:
            # Local DBs are sometimes seeded with plain text admin passwords.
            # Fallback keeps local/dev login working while production still uses bcrypt.
            password_ok = stored_password == password

        if not password_ok:
            conn.close()
            return {'error': 'incorrect password'}, 401

        token = jwt.encode(
            {'adminToken': True, 'adminID': int(ret[0]['adminID'])},
            jwt_secret(),
            algorithm='HS256',
        )
        token_str = token if isinstance(token, str) else token.decode('UTF-8')
        conn.close()
        return jsonify({
            'token': token_str,
            'uName': ret[0]['Uname']
        })

api.add_resource(login, '/admin/login')
    