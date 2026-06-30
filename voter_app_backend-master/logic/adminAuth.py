import logging

from flask import Flask, request, jsonify, Response, json, Blueprint
from flask_restful import Api, Resource
from flask_bcrypt import Bcrypt
import jwt
from datetime import datetime
from functools import wraps

from logic.app_config import apply_flask_config, jwt_secret
from logic.db import DB
from logic.email_normalize import normalize_email
from logic.login_security import (
    check_bcrypt_password,
    invalid_credentials_response,
    run_dummy_password_check,
)

try:
    import bcrypt as _bcrypt
except ImportError as exc:  # pragma: no cover
    raise RuntimeError("bcrypt is required for admin authentication") from exc
from logic.request_payload import merged_payload
from random import randint, seed
from logic.sql_errors import log_handler_error

logger = logging.getLogger(__name__)

app = Flask(__name__)
apply_flask_config(app)
adminAuthBp = Blueprint("admin_auth", __name__)
api = Api(adminAuthBp)

bcrypt = Bcrypt(app)


def _check_password(stored: str, password: str) -> bool:
    if not check_bcrypt_password(stored, password):
        if (stored or "").strip() and not (stored or "").strip().startswith("$2"):
            logger.warning("Admin login: password hash is not bcrypt")
        return False
    return True


class login(Resource):
    def post(self):
        try:
            p = merged_payload()
            email = normalize_email(p.get('email'))
            password = p.get('pass')
        except Exception as e:
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not email or not password:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                "SELECT * FROM admins WHERE LOWER(TRIM(email)) = %(email_)s",
                {"email_": email},
            )
            ret = cursor.fetchall()
        except Exception as e:
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        finally:
            conn.close()

        if cursor.rowcount != 1:
            logger.warning("Admin login failed: unknown email")
            run_dummy_password_check(bcrypt.check_password_hash, password)
            return invalid_credentials_response()

        admin_row = ret[0]
        if not _check_password(admin_row.get("passwordHash") or "", password):
            logger.warning(
                "Admin login failed: wrong password for adminID=%s",
                admin_row.get("adminID"),
            )
            return invalid_credentials_response()

        token = jwt.encode(
            {"adminToken": True, "adminID": int(admin_row["adminID"])},
            jwt_secret(),
            algorithm="HS256",
        )
        token_str = token if isinstance(token, str) else token.decode("UTF-8")
        return jsonify({"token": token_str, "uName": admin_row["Uname"]})

api.add_resource(login, '/admin/login')
    