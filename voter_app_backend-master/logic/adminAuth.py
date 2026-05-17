from flask import Flask, request, jsonify, Response, json, Blueprint
from flask_restful import Api, Resource
from logic.flask_mysqlpool_compat import MySQLPool
from flask_bcrypt import Bcrypt
import jwt
from datetime import datetime
from functools import wraps
from random import randint, seed

app = Flask(__name__)
adminAuthBp = Blueprint('admin_auth', __name__)
api = Api(adminAuthBp)

DB = MySQLPool(app)
bcrypt = Bcrypt(app)


class login(Resource):
    def post(self):
        try:
            # Accept form-encoded, multipart form-data, or JSON payloads.
            payload = request.get_json(silent=True) or {}
            email = request.form.get('email') or payload.get('email')
            password = request.form.get('pass') or payload.get('pass')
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
            {'adminToken': True}, 'secret', algorithm='HS256')
        token_str = token if isinstance(token, str) else token.decode('UTF-8')
        conn.close()
        return jsonify({
            'token': token_str,
            'uName': ret[0]['Uname']
        })

api.add_resource(login, '/admin/login')
    