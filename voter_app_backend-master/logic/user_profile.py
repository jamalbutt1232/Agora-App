"""Citizen user API — profile."""
from io import BytesIO
import base64

from flask import jsonify
from flask_restful import Resource
from PIL import Image

from logic.db import DB
from logic.jwt_auth import decode_citizen_user_id, token_required
from logic.email_normalize import normalize_email
from logic.request_payload import merged_payload
from logic.r2_uploads import (
    canonical_profile_picture_url,
    is_allowed_public_picture_url,
    request_public_api_base_url,
)
from logic.s3_storage import public_object_url, s3_bucket_name, upload_file_to_s3
from logic.sql_errors import log_handler_error


def _picture_url_from_payload(
    pic_raw: str,
    *,
    api_base_override: str | None = None,
) -> tuple[str | None, dict | None]:
    """
    Returns (picture_url, error_response).
    Accepts HTTPS publicUrl from R2 presigned flow or legacy base64 payload.
    """
    if not pic_raw:
        return None, None

    if pic_raw.startswith("http://") or pic_raw.startswith("https://"):
        if not is_allowed_public_picture_url(pic_raw, api_base_override):
            return None, (
                {"error": "invalid picture URL"},
                400,
            )
        return (
            canonical_profile_picture_url(pic_raw, api_base_override),
            None,
        )

    return None, None


class changeDetails(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            uName = merged_payload()["uName"]
            email = normalize_email(merged_payload()["email"])
            gender = merged_payload()["gender"]
            cID = merged_payload()["cID"]
            age = merged_payload()["age"]
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400

        if not uName or not email or not gender or not age or not cID:
            return {"error": "empty post variables"}, 400

        try:
            city_id_int = int(cID)
        except (TypeError, ValueError):
            return {"error": "invalid city"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute(
            "SELECT provinceID FROM city WHERE cityID = %s",
            (city_id_int,),
        )
        city_row = cursor.fetchone()
        if not city_row:
            conn.close()
            return {"error": "invalid city"}, 400
        province_id = int(city_row["provinceID"])

        query = """
            update users set Uname=%(uname)s, gender=%(gender)s, age=%(age)s,
                cityID=%(cID)s, provinceID=%(provinceID)s
            where LOWER(TRIM(email)) = %(email)s
        """

        pic_raw = (merged_payload().get("picture") or "").strip()
        remove_pic = str(merged_payload().get("removePicture") or "").lower() in (
            "1",
            "true",
            "yes",
        )
        picture_url = None
        saved_picture = None

        api_base = request_public_api_base_url()

        try:
            cursor.execute(
                query,
                {
                    "uname": uName,
                    "gender": gender,
                    "age": age,
                    "cID": city_id_int,
                    "provinceID": province_id,
                    "email": email,
                },
            )
            if remove_pic:
                cursor.execute(
                    "update users set picture = NULL where LOWER(TRIM(email)) = %(email)s",
                    {"email": email},
                )
                saved_picture = None
            elif pic_raw:
                direct_url, url_err = _picture_url_from_payload(
                    pic_raw,
                    api_base_override=api_base,
                )
                if url_err:
                    conn.close()
                    return url_err

                if direct_url:
                    picture_url = direct_url
                    cursor.execute(
                        "update users set picture = %(pic)s where LOWER(TRIM(email)) = %(email)s",
                        {"pic": picture_url, "email": email},
                    )
                else:
                    try:
                        user_id = decode_citizen_user_id()
                    except Exception as exc:
                        conn.close()
                        log_handler_error(exc)
                        return {"error": "invalid token"}, 403
                    try:
                        im = Image.open(BytesIO(base64.b64decode(pic_raw)))
                        in_mem_file = BytesIO()
                        fmt = im.format or "PNG"
                        im.save(in_mem_file, format=fmt)
                        in_mem_file.seek(0)
                        obj_key = f"user-{user_id}.png"
                        upload_err = upload_file_to_s3(
                            in_mem_file, s3_bucket_name(), obj_key
                        )
                        if upload_err is not None:
                            raise RuntimeError(str(upload_err))
                        picture_url = public_object_url(obj_key)
                        cursor.execute(
                            "update users set picture = %(pic)s where LOWER(TRIM(email)) = %(email)s",
                            {"pic": picture_url, "email": email},
                        )
                    except Exception as exc:
                        conn.close()
                        log_handler_error(exc)
                        return {"error": "picture upload failed"}, 400
            conn.commit()
            if not remove_pic:
                saved_picture = picture_url
            if pic_raw and not saved_picture and not remove_pic:
                cursor.execute(
                    "SELECT picture FROM users WHERE LOWER(TRIM(email)) = %(email)s",
                    {"email": email},
                )
                row = cursor.fetchone()
                if row and row.get("picture"):
                    saved_picture = str(row["picture"]).strip() or None
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500

        conn.close()
        if remove_pic:
            return jsonify({"picture": None})
        if saved_picture:
            return jsonify({"picture": saved_picture})
        return "", 200


def register_user_profile_routes(api):
    api.add_resource(changeDetails, "/user/changeDetails")
