import logging

from flask import Flask, request, jsonify, Response, json, Blueprint, current_app, has_app_context
from flask_restful import Api, Resource
from flask_bcrypt import Bcrypt
from logic.db import DB
import jwt
import os
from datetime import datetime, date
from functools import wraps
from random import randint, seed
from flask_mail import Mail,  Message

import secrets

from logic.app_config import apply_flask_config, jwt_secret
from logic.login_security import (
    invalid_credentials_response,
    run_dummy_password_check,
)
from logic.password_reset import (
    RATE_LIMIT_ERROR,
    RATE_LIMIT_UNAVAILABLE_ERROR,
    get_client_ip,
    password_reset_not_found_response,
    password_reset_success_response,
    safe_check_password_reset_rate_limit,
)
from logic.email_delivery import deliver_verification_email
from logic.email_normalize import normalize_email
from logic.geo_public import register_geo_public_routes
from logic.google_auth import (
    GoogleTokenError,
    session_payload_from_row,
    verify_google_id_token,
)
from logic.jwt_auth import decode_citizen_user_id, token_required
from logic.request_payload import merged_payload
from logic.user_privacy import parse_gdpr_consent
from logic.sql_errors import log_handler_error

logger = logging.getLogger(__name__)

app = Flask(__name__)
apply_flask_config(app)
userAuthBp = Blueprint('user_auth', __name__)
api = Api(userAuthBp)


def _env_bool(name: str, default: str = "false") -> bool:
    v = os.environ.get(name, default)
    return str(v).lower() in ("1", "true", "yes", "on")

bcrypt = Bcrypt(app)

mail = Mail(app)


def _active_mail_and_app():
    """Prefer the request-bound Flask-Mail instance from main.app when available."""
    if has_app_context():
        bound_app = current_app._get_current_object()
        ext = bound_app.extensions.get("mail")
        if ext is not None:
            # Return Flask-Mail state + the request app (credentials sync on send).
            return ext, bound_app
    return mail, app


def _email_send_failed_response(send_err: str | None):
    return {
        "error": send_err or "Could not send verification email. Please try again later.",
        "code": "email_send_failed",
        "canResend": True,
    }, 503


def _is_duplicate_email_error(exc: BaseException) -> bool:
    msg = str(exc).lower()
    return "1062" in msg or "duplicate" in msg


def _send_signup_verification(email: str, v_code: int):
    active_mail, active_app = _active_mail_and_app()
    return deliver_verification_email(
        active_mail,
        active_app,
        to=email,
        subject="Verification code for AGORA",
        code=v_code,
        context="signup",
    )


def _skip_smtp_email() -> bool:
    """Legacy helper — prefer logic.email_delivery.should_use_dev_email_fallback()."""
    from logic.email_delivery import should_use_dev_email_fallback

    return should_use_dev_email_fallback()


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
            uName = merged_payload()["uName"]
            email = normalize_email(merged_payload()["email"])
            cID = merged_payload()["cID"]
            password = merged_payload()["pass"]
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400

        gender_in = (merged_payload().get("gender") or "").strip()
        gender_db = gender_in if gender_in else "U"
        province_id_raw = (merged_payload().get("provinceID") or "").strip()
        age_raw = (merged_payload().get("age") or "").strip()
        dob_raw = (merged_payload().get("dob") or "").strip()

        if not uName or not email or not cID or not password:
            return {"error": "empty post variables"}, 400

        age_int, age_err = _parse_signup_age_int(dob_raw, age_raw)
        if age_err:
            return {"error": age_err}, 400

        consent, consent_err = parse_gdpr_consent(merged_payload(), required=True)
        if consent_err:
            return {"error": consent_err}, 400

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
            INSERT INTO users (
                Uname, email, gender, cityID, provinceID, age, passwordHash, vCode,
                privacyAccepted, dataProcessingConsent, termsAccepted,
                notificationsConsent, consentAt
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW())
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
                    consent["privacyAccepted"],
                    consent["dataProcessingConsent"],
                    consent["termsAccepted"],
                    consent["notificationsConsent"],
                ),
            )
            conn.commit()
        except Exception as e:
            if _is_duplicate_email_error(e):
                try:
                    conn.rollback()
                except Exception:
                    pass
                try:
                    cursor.execute(
                        """
                        SELECT userID, verified FROM users
                        WHERE LOWER(TRIM(email)) = %(email)s
                        LIMIT 1
                        """,
                        {"email": email},
                    )
                    existing = cursor.fetchone()
                except Exception as lookup_err:
                    conn.close()
                    log_handler_error(lookup_err)
                    return {"error": "SQL query fail"}, 500

                if existing and int(existing.get("verified") or 0) == 1:
                    conn.close()
                    return {"error": "email already registered"}, 409

                if existing:
                    # Unverified account: refresh password/profile + code, then resend.
                    try:
                        cursor.execute(
                            """
                            UPDATE users SET
                                Uname = %(uName)s,
                                gender = %(gender)s,
                                cityID = %(cityID)s,
                                provinceID = %(provinceID)s,
                                age = %(age)s,
                                passwordHash = %(passwordHash)s,
                                vCode = %(vCode)s,
                                privacyAccepted = %(privacyAccepted)s,
                                dataProcessingConsent = %(dataProcessingConsent)s,
                                termsAccepted = %(termsAccepted)s,
                                notificationsConsent = %(notificationsConsent)s,
                                consentAt = NOW()
                            WHERE userID = %(userID)s AND verified = 0
                            """,
                            {
                                "userID": existing["userID"],
                                "uName": uName,
                                "gender": gender_db,
                                "cityID": c_id_int,
                                "provinceID": province_id,
                                "age": age_int,
                                "passwordHash": pw_str,
                                "vCode": vCode,
                                "privacyAccepted": consent["privacyAccepted"],
                                "dataProcessingConsent": consent["dataProcessingConsent"],
                                "termsAccepted": consent["termsAccepted"],
                                "notificationsConsent": consent["notificationsConsent"],
                            },
                        )
                        conn.commit()
                    except Exception as upd_err:
                        conn.close()
                        log_handler_error(upd_err)
                        return {"error": "SQL query fail"}, 500

                    sent_ok, send_err = _send_signup_verification(email, vCode)
                    conn.close()
                    if not sent_ok:
                        return _email_send_failed_response(send_err)
                    return {"rows affected": 1, "resumedUnverified": True}, 200

                conn.close()
                return {"error": "email already registered"}, 409

            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500

        sent_ok, send_err = _send_signup_verification(email, vCode)
        if not sent_ok:
            # Keep the unverified account so the client can open Verify + Resend.
            conn.close()
            return _email_send_failed_response(send_err)

        conn.close()
        return {"rows affected": cursor.rowcount}, 200

class verify(Resource):
    def post(self):
        try:
            email = normalize_email(merged_payload()['email'])
            vCode = merged_payload()['vCode']
            # print(merged_payload())
        except Exception as e:
            # print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not email or not vCode:
            return {'error': 'empty post variables'}, 400

        # create connection
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
      
        query = '''
            update users set verified = 1
            where LOWER(TRIM(email)) = %(email)s and vCode = %(vCode)s   
        '''

        try:
            cursor.execute(query, {'email':email , 'vCode':vCode})
            conn.commit()
            rowcount = cursor.rowcount
            conn.close()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500

        return {'rows affected': rowcount}, 200


class resendVerification(Resource):
    """Regenerate and email a verification code for an unverified account."""

    def post(self):
        try:
            email = normalize_email(merged_payload().get("email"))
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
        if not email:
            return {"error": "empty post variables"}, 400

        v_code = None
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                SELECT userID, verified FROM users
                WHERE LOWER(TRIM(email)) = %(email)s
                LIMIT 1
                """,
                {"email": email},
            )
            row = cursor.fetchone()
            if not row:
                return {"error": "email not found"}, 404
            if int(row.get("verified") or 0) == 1:
                return {"error": "already verified"}, 409

            v_code = randint(100000, 999999)
            cursor.execute(
                "UPDATE users SET vCode = %(vCode)s WHERE userID = %(userID)s",
                {"vCode": v_code, "userID": row["userID"]},
            )
            conn.commit()
        except Exception as e:
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        finally:
            try:
                conn.close()
            except Exception:
                pass

        sent_ok, send_err = _send_signup_verification(email, v_code)
        if not sent_ok:
            return _email_send_failed_response(send_err)
        return {"ok": True}, 200


class login(Resource):
    def post(self):
        try:
            email = normalize_email(merged_payload()['email'])
            password = merged_payload()['pass']
        except Exception as e:
            # print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not email or not password:
            return {'error': 'empty post variables'}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                SELECT userID, passwordHash, Uname, gender, cityID, age,
                       verified, premiumUser, picture
                FROM users WHERE LOWER(TRIM(email)) = %(email)s
                """,
                {"email": email},
            )
            ret = cursor.fetchall()
        except Exception as e:
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        finally:
            conn.close()

        if cursor.rowcount != 1:
            logger.warning("Citizen login failed: unknown email")
            run_dummy_password_check(bcrypt.check_password_hash, password)
            return invalid_credentials_response()

        row = ret[0]
        try:
            password_ok = bcrypt.check_password_hash(row["passwordHash"], password)
        except ValueError:
            logger.warning(
                "Citizen login failed: invalid password hash for userID=%s",
                row.get("userID"),
            )
            password_ok = False

        if not password_ok:
            logger.warning(
                "Citizen login failed: wrong password for userID=%s",
                row.get("userID"),
            )
            return invalid_credentials_response()

        if row["verified"] == 0:
            logger.warning(
                "Citizen login failed: account not verified for userID=%s",
                row.get("userID"),
            )
            return invalid_credentials_response()

        token = jwt.encode({"userID": row["userID"]}, jwt_secret(), algorithm="HS256")
        token_str = token if isinstance(token, str) else token.decode("UTF-8")
        pic = (row.get("picture") or "").strip() or None
        return jsonify({
            "token": token_str,
            "uName": row["Uname"],
            "gender": row["gender"],
            "cityID": row["cityID"],
            "age": row["age"],
            "premiumUser": row["premiumUser"],
            "userID": row["userID"],
            "picture": pic,
        })

class requestReset(Resource):
    def post(self):
        try:
            email = (merged_payload().get("email") or "").strip().lower()
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
        if not email:
            return {"error": "empty post variables"}, 400

        allowed, rate_reason, limiter_failed = safe_check_password_reset_rate_limit(
            email
        )
        if limiter_failed:
            return {"error": RATE_LIMIT_UNAVAILABLE_ERROR}, 500
        if not allowed:
            logger.warning(
                "Password reset rate limited (%s) ip=%s email=%s",
                rate_reason,
                get_client_ip(),
                email,
            )
            return {"error": RATE_LIMIT_ERROR}, 429

        logger.info("Password reset attempt ip=%s email=%s", get_client_ip(), email)

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                "SELECT userID FROM users WHERE email = %(email)s",
                {"email": email},
            )
            row = cursor.fetchone()
        except Exception as e:
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        finally:
            conn.close()

        if not row:
            logger.info("Password reset: no account for email=%s", email)
            return password_reset_not_found_response()

        v_code = randint(100000, 999999)
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                "UPDATE users SET vCode = %(vCode)s WHERE email = %(email)s",
                {"vCode": v_code, "email": email},
            )
            conn.commit()
        except Exception as e:
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        finally:
            conn.close()

        active_mail, active_app = _active_mail_and_app()
        sent_ok, send_err = deliver_verification_email(
            active_mail,
            active_app,
            to=email,
            subject="Reset code for AGORA",
            code=v_code,
            context="password_reset",
        )
        if not sent_ok:
            logger.warning(
                "Password reset email delivery failed for userID=%s",
                row.get("userID"),
            )
            return {"error": send_err or "Could not send reset code. Please try again later."}, 500

        logger.info("Password reset code sent for userID=%s", row.get("userID"))
        return password_reset_success_response()


class resetPassword(Resource):
    def post(self):
        try:
            email = normalize_email(merged_payload()['email'])
            vCode = merged_payload()['vCode']
            newPassword = merged_payload()['password']
        except Exception as e:
            # print(e)
            log_handler_error(e)
            return {'error': 'incorrect post variables'}, 400
        if not email or not vCode or not newPassword:
            return {'error': 'empty post variables'}, 400
        
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        pw_hash = bcrypt.generate_password_hash(newPassword)
       
        try:
            cursor.execute(
                """
                update users set passwordHash = %(hash)s
                where LOWER(TRIM(email)) = %(email)s and vCode = %(vCode)s
                """,
                {
                    "hash": pw_hash.decode("utf-8"),
                    "email": email,
                    "vCode": vCode,
                },
            )
            rc = cursor.rowcount
            conn.close()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {'error': 'SQL query fail'}, 500
        

        if rc!= 1:
            return {'error':'Did you enter the correct verification code?'}, 200
        return {'message':'password updated'}, 200


def _issue_citizen_jwt(user_id: int) -> str:
    token = jwt.encode({"userID": user_id}, jwt_secret(), algorithm="HS256")
    return token if isinstance(token, str) else token.decode("utf-8")


def _fetch_user_by_email(cursor, email: str):
    cursor.execute(
        """
        SELECT userID, Uname, email, gender, cityID, provinceID, age,
               verified, premiumUser, googleID, authProvider, picture
        FROM users
        WHERE email = %(email)s
        """,
        {"email": email},
    )
    return cursor.fetchone()


def _fetch_user_by_id(cursor, user_id: int):
    cursor.execute(
        """
        SELECT userID, Uname, email, gender, cityID, provinceID, age,
               verified, premiumUser, googleID, authProvider, picture
        FROM users
        WHERE userID = %(userID)s
        """,
        {"userID": user_id},
    )
    return cursor.fetchone()


def _unusable_password_hash() -> str:
    raw = secrets.token_urlsafe(48)
    pw_hash = bcrypt.generate_password_hash(raw)
    return pw_hash.decode("utf-8") if isinstance(pw_hash, bytes) else str(pw_hash)


class googleAuth(Resource):
    def post(self):
        body = request.get_json(silent=True)
        if not isinstance(body, dict):
            return {"error": "expected JSON body"}, 400
        id_token_raw = body.get("idToken")
        if id_token_raw is None:
            return {"error": "missing idToken"}, 400

        try:
            google_user = verify_google_id_token(str(id_token_raw))
        except GoogleTokenError as exc:
            log_handler_error(exc)
            return {"error": exc.message}, exc.status_code

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row = _fetch_user_by_email(cursor, google_user["email"])
            if row:
                user_id = row["userID"]
                stored_gid = (row.get("googleID") or "").strip()
                if stored_gid and stored_gid != google_user["googleId"]:
                    conn.close()
                    return {"error": "email already linked to another Google account"}, 409
                cursor.execute(
                    """
                    UPDATE users
                    SET googleID = COALESCE(googleID, %(googleID)s),
                        picture = COALESCE(%(picture)s, picture),
                        verified = GREATEST(verified, 1)
                    WHERE userID = %(userID)s
                    """,
                    {
                        "userID": user_id,
                        "googleID": google_user["googleId"],
                        "picture": google_user.get("picture"),
                    },
                )
                conn.commit()
                row = _fetch_user_by_id(cursor, user_id)
            else:
                pw_str = _unusable_password_hash()
                cursor.execute(
                    """
                    INSERT INTO users (
                        Uname, email, gender, cityID, provinceID, age,
                        passwordHash, verified, authProvider, googleID, picture
                    )
                    VALUES (
                        %(uName)s, %(email)s, %(gender)s, NULL, NULL, NULL,
                        %(passwordHash)s, 1, %(authProvider)s, %(googleID)s, %(picture)s
                    )
                    """,
                    {
                        "uName": google_user["name"][:90],
                        "email": google_user["email"],
                        "gender": "U",
                        "passwordHash": pw_str,
                        "authProvider": "google",
                        "googleID": google_user["googleId"],
                        "picture": google_user.get("picture"),
                    },
                )
                conn.commit()
                user_id = cursor.lastrowid
                row = _fetch_user_by_id(cursor, user_id)

            token_str = _issue_citizen_jwt(user_id)
            conn.close()
            return jsonify(session_payload_from_row(row, token_str))
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500


class completeGoogleProfile(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            user_id = decode_citizen_user_id()
        except Exception:
            return {"message": "Token is invalid"}, 403

        p = merged_payload()
        age_raw = (p.get("age") or "").strip()
        gender_in = (p.get("gender") or "").strip()
        province_id_raw = (p.get("provinceID") or "").strip()
        c_id_raw = (p.get("cityID") or p.get("cID") or "").strip()

        if not age_raw or not province_id_raw or not c_id_raw:
            return {"error": "empty post variables"}, 400

        age_int, age_err = _parse_signup_age_int("", age_raw)
        if age_err:
            return {"error": age_err}, 400

        consent, consent_err = parse_gdpr_consent(p, required=True)
        if consent_err:
            return {"error": consent_err}, 400

        gender_db = gender_in if gender_in and gender_in.upper() != "U" else ""
        if not gender_db:
            return {"error": "gender required"}, 400

        try:
            c_id_int = int(c_id_raw)
            form_prov = int(province_id_raw)
        except Exception:
            return {"error": "invalid city or province"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                "SELECT provinceID FROM city WHERE cityID = %s",
                (c_id_int,),
            )
            crow = cursor.fetchone()
            if not crow:
                conn.close()
                return {"error": "invalid city"}, 400
            if int(crow["provinceID"]) != form_prov:
                conn.close()
                return {"error": "provinceID does not match city"}, 400

            cursor.execute(
                """
                UPDATE users
                SET age = %(age)s, gender = %(gender)s,
                    cityID = %(cityID)s, provinceID = %(provinceID)s,
                    privacyAccepted = %(privacyAccepted)s,
                    dataProcessingConsent = %(dataProcessingConsent)s,
                    termsAccepted = %(termsAccepted)s,
                    notificationsConsent = %(notificationsConsent)s,
                    consentAt = COALESCE(consentAt, NOW())
                WHERE userID = %(userID)s
                """,
                {
                    "age": age_int,
                    "gender": gender_db,
                    "cityID": c_id_int,
                    "provinceID": form_prov,
                    "userID": user_id,
                    "privacyAccepted": consent["privacyAccepted"],
                    "dataProcessingConsent": consent["dataProcessingConsent"],
                    "termsAccepted": consent["termsAccepted"],
                    "notificationsConsent": consent["notificationsConsent"],
                },
            )
            conn.commit()
            row = _fetch_user_by_id(cursor, user_id)
            conn.close()
            if not row:
                logger.warning(
                    "completeGoogleProfile: user missing after update userID=%s",
                    user_id,
                )
                return {"error": "unauthorized"}, 401
            token_str = _issue_citizen_jwt(user_id)
            return jsonify(session_payload_from_row(row, token_str))
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500


api.add_resource(signUp, '/auth/signup')
api.add_resource(login, '/auth/login')
api.add_resource(verify, '/auth/verify')
api.add_resource(resendVerification, '/auth/resendVerification')
api.add_resource(requestReset, '/auth/requestReset')
api.add_resource(resetPassword, '/auth/resetPassword')
api.add_resource(googleAuth, '/auth/google')
api.add_resource(completeGoogleProfile, '/auth/completeGoogleProfile')
register_geo_public_routes(api)