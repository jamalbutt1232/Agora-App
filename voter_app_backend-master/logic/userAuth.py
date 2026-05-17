from flask import Flask, request, jsonify, Response, json, Blueprint
from flask_restful import Api, Resource
from logic.flask_mysqlpool_compat import MySQLPool
from flask_bcrypt import Bcrypt
import jwt
import os
from datetime import datetime, date
from functools import wraps
from random import randint, seed
from flask_mail import Mail,  Message


app = Flask(__name__)
userAuthBp = Blueprint('user_auth', __name__)
api = Api(userAuthBp)


def _env_bool(name: str, default: str = "false") -> bool:
    v = os.environ.get(name, default)
    return str(v).lower() in ("1", "true", "yes", "on")


# SMTP for verification / password-reset emails. Override via env; for local dev set
# SKIP_SIGNUP_EMAIL=1 to skip SMTP and print the code in the server console instead.
app.config.update(
    MAIL_SERVER=os.environ.get("MAIL_SERVER", "smtp.gmail.com"),
    MAIL_PORT=int(os.environ.get("MAIL_PORT", "465")),
    MAIL_USE_SSL=_env_bool("MAIL_USE_SSL", "true"),
    MAIL_USE_TLS=False,
    MAIL_USERNAME=os.environ.get("MAIL_USERNAME", "appagora7@gmail.com"),
    MAIL_PASSWORD=os.environ.get("MAIL_PASSWORD", "devpassword1"),
)

DB = MySQLPool(app)
bcrypt = Bcrypt(app)

mail = Mail(app)


def _skip_smtp_email() -> bool:
    return os.environ.get("SKIP_SIGNUP_EMAIL", "").lower() in ("1", "true", "yes", "on")


def _parse_signup_age_int(dob_raw, age_raw):
    """
    Spec 2.1.4: require 18+ via DOB (preferred) or legacy numeric age.
    Returns (age_int, None) or (None, error_code).
    """
    dob_raw = (dob_raw or "").strip()
    age_raw = (age_raw or "").strip()
    if dob_raw:
        try:
            parts = dob_raw.split("-")
            if len(parts) != 3:
                return None, "invalid dob"
            y, mo, da = int(parts[0]), int(parts[1]), int(parts[2])
            born = date(y, mo, da)
        except Exception:
            return None, "invalid dob"
        today = date.today()
        if born > today:
            return None, "invalid dob"
        age = today.year - born.year - (
            (today.month, today.day) < (born.month, born.day)
        )
        if age < 18:
            return None, "under 18"
        if age > 120:
            return None, "invalid dob"
        return age, None
    if age_raw:
        try:
            age = int(age_raw)
        except Exception:
            return None, "invalid age"
        if age < 18:
            return None, "under 18"
        if age > 120:
            return None, "invalid age"
        return age, None
    return None, "dob or age required"


class signUp(Resource):
    # method_decorators=[token_required]
    def post(self):
        try:
            uName = request.form["uName"]
            email = request.form["email"]
            cID = request.form["cID"]
            password = request.form["pass"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400

        gender_in = (request.form.get("gender") or "").strip()
        gender_db = gender_in if gender_in else "U"
        province_id_raw = (request.form.get("provinceID") or "").strip()
        age_raw = (request.form.get("age") or "").strip()
        dob_raw = (request.form.get("dob") or "").strip()

        if not uName or not email or not cID or not password:
            return {"error": "empty post variables"}, 400

        age_int, age_err = _parse_signup_age_int(dob_raw, age_raw)
        if age_err:
            return {"error": age_err}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        try:
            c_id_int = int(cID)
        except Exception:
            conn.close()
            return {"error": "invalid city"}, 400

        cursor.execute(
            "SELECT provinceID FROM city WHERE cityID = %s",
            (c_id_int,),
        )
        crow = cursor.fetchone()
        if not crow:
            conn.close()
            return {"error": "invalid city"}, 400
        canonical_prov = int(crow["provinceID"])

        if province_id_raw:
            try:
                form_prov = int(province_id_raw)
            except Exception:
                conn.close()
                return {"error": "invalid provinceID"}, 400
            if form_prov != canonical_prov:
                conn.close()
                return {"error": "provinceID does not match city"}, 400
            province_id = form_prov
        else:
            province_id = canonical_prov

        vCode = randint(100000, 999999)
        pw_hash = bcrypt.generate_password_hash(password)
        pw_str = (
            pw_hash.decode("utf-8")
            if isinstance(pw_hash, bytes)
            else str(pw_hash)
        )

        query = """
            INSERT INTO users (Uname, email, gender, cityID, provinceID, age, passwordHash, vCode)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """
        try:
            cursor.execute(
                query,
                (
                    uName,
                    email,
                    gender_db,
                    c_id_int,
                    province_id,
                    age_int,
                    pw_str,
                    vCode,
                ),
            )
            conn.commit()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500

        try:
            if _skip_smtp_email():
                # Local dev: no SMTP; read the code in the Flask console.
                print(f"[signup] SKIP_SIGNUP_EMAIL — vCode for {email}: {vCode}")
            else:
                mail.send_message(
                    "Verification code for AGORA",
                    sender=app.config["MAIL_USERNAME"],
                    recipients=[email],
                    body="code = {}".format(vCode),
                )
        except Exception as e:
            # Remove row so the user can retry signup after fixing SMTP or using SKIP_SIGNUP_EMAIL.
            try:
                cursor.execute("DELETE FROM users WHERE email = %s", (email,))
                conn.commit()
            except Exception:
                pass
            conn.close()
            return {"error": "Email send failed", "exception": str(e)}, 500

        conn.close()
        return {"rows affected": cursor.rowcount}, 200

class verify(Resource):
    def post(self):
        try:
            email = request.form['email']
            vCode = request.form['vCode']
            # print(request.form)
        except Exception as e:
            # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not email or not vCode:
            return {'error': 'empty post variables'}, 400

        # create connection
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
      
        query = '''
            update users set verified = 1
            where email = %(email)s and vCode = %(vCode)s   
        '''

        try:
            cursor.execute(query, {'email':email , 'vCode':vCode})
            conn.close()
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500

        return {'rows affected': cursor.rowcount}, 200


class login(Resource):
    def post(self):
        try:
            email = request.form['email']
            password = request.form['pass']
        except Exception as e:
            # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not email or not password:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        query = '''
                select userID, passwordHash, Uname, gender, cityID, age,
                verified, premiumUser from users where email = '{}'
        '''.format(email)
        # print(query)
        try:
            cursor.execute(query)

        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        
        ret = cursor.fetchall()
        if cursor.rowcount != 1:
            conn.close()
            return {'error': 'email not found'}, 401

        if not bcrypt.check_password_hash(ret[0]['passwordHash'], password):
            conn.close()
            return {'error': 'incorrect password'}, 401

        if ret[0]['verified'] == 0:
            conn.close()
            return {'error': 'user not verified'}, 401

        token = jwt.encode(
            {'userID': ret[0]['userID']}, 'secret', algorithm='HS256')
        token_str = token if isinstance(token, str) else token.decode('UTF-8')
        conn.close()
        return jsonify({
            'token': token_str,
            'uName': ret[0]['Uname'],
            'gender': ret[0]['gender'],
            'cityID': ret[0]['cityID'],
            'age': ret[0]['age'],
            'premiumUser': ret[0]['premiumUser'],
            'userID': ret[0]['userID']
        })

class requestReset(Resource):
    def post(self):
        try:
            email = request.form['email']
            
        except Exception as e:
            # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not email:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        query = '''
                select userID, passwordHash, Uname, gender, cityID, age,
                verified, premiumUser from users where email = '{}'
        '''.format(email)
        try:
            cursor.execute(query)

        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        
        ret = cursor.fetchall()
        if cursor.rowcount != 1:
            conn.close()
            return {'error': 'email not found'}, 401

        # prep query
        # seed(datetime.now())
        vCode = randint(100000, 999999)
        query = 'update users set vCode = %(vCode)s where email = %(email)s'
        # print(query)
        try:
            cursor.execute(query, {'vCode':vCode, 'email':email})
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        conn.close()
        try:
            if _skip_smtp_email():
                print(f"[requestReset] SKIP_SIGNUP_EMAIL — vCode for {email}: {vCode}")
            else:
                mail.send_message(
                    "Reset code for AGORA",
                    sender=app.config["MAIL_USERNAME"],
                    recipients=[email],
                    body="code = {}".format(vCode),
                )
        except Exception as e:
            return {"error": "Email send failed", "exception": str(e)}, 500
        return {"message": "Reset code sent"}, 200


class resetPassword(Resource):
    def post(self):
        try:
            email = request.form['email']
            vCode = request.form['vCode']
            newPassword = request.form['password']
        except Exception as e:
            # print(e)
            return {'error': 'incorrect post variables', 'exception': str(e)}, 400
        if not email or not vCode or not newPassword:
            return {'error': 'empty post variables'}, 400
        
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        pw_hash = bcrypt.generate_password_hash(newPassword)
       
        query = '''
            update users set passwordHash = '{}'
            where email = %(email)s and vCode = %(vCode)s   
        '''.format(pw_hash.decode('utf-8'))
        # print(query)
        try:
            cursor.execute(query, {'email':email , 'vCode':vCode})
            rc = cursor.rowcount
            conn.close()
        except Exception as e:
            conn.close()
            return {'error': 'SQL query fail', 'exception': str(e)}, 500
        

        if rc!= 1:
            return {'error':'Did you enter the correct verification code?'}, 200
        return {'message':'password updated'}, 200


class listProvinces(Resource):
    """Public: all provinces for signup / profile pickers (`province` table)."""

    def post(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                "SELECT provinceID, provinceName AS name FROM province ORDER BY provinceName"
            )
            rows = cursor.fetchall()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
        conn.close()
        return jsonify(rows)


class listCities(Resource):
    """Public: cities in one province (`city` table). Form: `provinceID`."""

    def post(self):
        province_raw = (request.form.get("provinceID") or request.form.get("provinceId") or "").strip()
        if not province_raw:
            return {"error": "provinceID required"}, 400
        try:
            pid = int(province_raw)
        except Exception:
            return {"error": "invalid provinceID"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                SELECT cityID, provinceID, cityName AS name
                FROM city
                WHERE provinceID = %(pid)s
                ORDER BY cityName
                """,
                {"pid": pid},
            )
            rows = cursor.fetchall()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
        conn.close()
        return jsonify(rows)


class getCityById(Resource):
    """Public: one city + province name (profile display). Form: `cityID`."""

    def post(self):
        city_raw = (request.form.get("cityID") or request.form.get("cityId") or "").strip()
        if not city_raw:
            return {"error": "cityID required"}, 400
        try:
            cid = int(city_raw)
        except Exception:
            return {"error": "invalid cityID"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                SELECT c.cityID, c.provinceID, c.cityName AS name, p.provinceName AS provinceName
                FROM city c
                JOIN province p ON p.provinceID = c.provinceID
                WHERE c.cityID = %(cid)s
                """,
                {"cid": cid},
            )
            row = cursor.fetchone()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500
        conn.close()
        if not row:
            return {"error": "city not found"}, 404
        # Same as listProvinces/listCities: return jsonify(...) only — (jsonify(x), 200)
        # makes Flask-RESTful try to JSON-serialize the Response and raises TypeError.
        return jsonify(row)


api.add_resource(signUp, '/auth/signup')
api.add_resource(login, '/auth/login')
api.add_resource(verify, '/auth/verify')
api.add_resource(requestReset, '/auth/requestReset')
api.add_resource(resetPassword, '/auth/resetPassword')
api.add_resource(listProvinces, '/auth/provinces')
api.add_resource(listCities, '/auth/cities')
api.add_resource(getCityById, '/auth/cityById')