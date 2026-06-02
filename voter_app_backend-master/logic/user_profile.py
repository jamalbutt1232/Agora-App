"""Citizen user API — profile."""
from io import BytesIO
import base64

from flask import jsonify
from flask_restful import Resource
from PIL import Image

from logic.db import DB
from logic.jwt_auth import decode_citizen_user_id, token_required
from logic.request_payload import merged_payload
from logic.r2_uploads import is_allowed_public_picture_url
from logic.s3_storage import public_object_url, s3_bucket_name, upload_file_to_s3


def _picture_url_from_payload(pic_raw: str) -> tuple[str | None, dict | None]:
    """
    Returns (picture_url, error_response).
    Accepts HTTPS publicUrl from R2 presigned flow or legacy base64 payload.
    """
    if not pic_raw:
        return None, None

    if pic_raw.startswith("http://") or pic_raw.startswith("https://"):
        if not is_allowed_public_picture_url(pic_raw):
            return None, (
                {"error": "invalid picture URL", "exception": "URL must use configured R2 public base"},
                400,
            )
        return pic_raw, None

    return None, None


class changeDetails(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            uName = merged_payload()["uName"]
            email = merged_payload()["email"]
            gender = merged_payload()["gender"]
            cID = merged_payload()["cID"]
            age = merged_payload()["age"]
        except Exception as e:
            return {"error": "incorrect post variables", "exception": str(e)}, 400

        if not uName or not email or not gender or not age or not cID:
            return {"error": "empty post variables"}, 400

        pic_raw = (merged_payload().get("picture") or "").strip()
        picture_url = None

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        query = """
            update users set Uname=%(uname)s, gender=%(gender)s, age=%(age)s, cityID=%(cID)s
            where email = %(email)s
        """

        try:
            cursor.execute(
                query,
                {
                    "uname": uName,
                    "gender": gender,
                    "age": age,
                    "cID": cID,
                    "email": email,
                },
            )
            if pic_raw:
                direct_url, url_err = _picture_url_from_payload(pic_raw)
                if url_err:
                    conn.close()
                    return url_err

                if direct_url:
                    picture_url = direct_url
                    cursor.execute(
                        "update users set picture = %(pic)s where email = %(email)s",
                        {"pic": picture_url, "email": email},
                    )
                else:
                    try:
                        user_id = decode_citizen_user_id()
                    except Exception as exc:
                        conn.close()
                        return {"error": "invalid token", "exception": str(exc)}, 403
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
                            "update users set picture = %(pic)s where email = %(email)s",
                            {"pic": picture_url, "email": email},
                        )
                    except Exception as exc:
                        conn.close()
                        return {"error": "picture upload failed", "exception": str(exc)}, 400
            conn.commit()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail", "exception": str(e)}, 500

        conn.close()
        if picture_url:
            return jsonify({"picture": picture_url})
        return "", 200


def register_user_profile_routes(api):
    api.add_resource(changeDetails, "/user/changeDetails")
