"""Protected media upload routes (R2 presigned URLs) + public object proxy."""
import re

from botocore.exceptions import BotoCoreError, ClientError
from flask import Response, request
from flask_restful import Resource

from logic.jwt_auth import token_required
from logic.r2_uploads import (
    R2UploadError,
    create_presigned_image_upload,
    get_r2_client,
    r2_bucket_name,
    r2_configured,
    request_public_api_base_url,
)
from logic.sql_errors import log_handler_error

_KEY_SAFE = re.compile(r"^[a-z0-9][a-z0-9_./-]{0,256}$", re.IGNORECASE)


def _json_body() -> dict:
    data = request.get_json(silent=True)
    if isinstance(data, dict):
        return data
    return {}


def _validate_object_key(object_key: str) -> str | None:
    key = (object_key or "").strip().lstrip("/")
    if not key or ".." in key or not _KEY_SAFE.fullmatch(key):
        return None
    return key


class PresignedUpload(Resource):
    """`POST /media/presigned-upload` — presigned PUT URL for direct client → R2 upload."""

    method_decorators = [token_required]

    def post(self):
        body = _json_body()
        file_name = body.get("fileName")
        file_type = body.get("fileType")
        folder = body.get("folder")
        file_size = body.get("fileSize")

        if not file_name or not file_type or not folder:
            return {
                "error": "missing fields",
            }, 400

        try:
            if file_size is not None and file_size != "":
                file_size = int(file_size)
            else:
                file_size = None
        except (TypeError, ValueError):
            return {"error": "invalid fileSize"}, 400

        try:
            result = create_presigned_image_upload(
                file_name=str(file_name),
                file_type=str(file_type),
                folder=str(folder),
                file_size=file_size,
                api_base_override=request_public_api_base_url(),
            )
        except R2UploadError as exc:
            log_handler_error(exc)
            return {"error": "upload failed"}, exc.status_code

        return result, 200


class MediaObjectServe(Resource):
    """
    `GET /media/object/<path>` — stream an R2 object through the API.
    Used when the bucket is private but clients need to display profile photos.
    """

    def get(self, object_key: str):
        key = _validate_object_key(object_key)
        if not key:
            return {"error": "invalid object key"}, 400
        if not r2_configured():
            return {"error": "R2 not configured"}, 503

        client = get_r2_client()
        if client is None:
            return {"error": "R2 not configured"}, 503

        try:
            obj = client.get_object(Bucket=r2_bucket_name(), Key=key)
            body = obj["Body"].read()
            content_type = obj.get("ContentType") or "application/octet-stream"
        except ClientError as exc:
            code = exc.response.get("Error", {}).get("Code", "")
            if code in ("NoSuchKey", "404", "NotFound"):
                return {"error": "object not found"}, 404
            log_handler_error(exc)
            return {"error": "could not read object"}, 502
        except BotoCoreError as exc:
            log_handler_error(exc)
            return {"error": "could not read object"}, 502

        return Response(
            body,
            mimetype=content_type,
            headers={"Cache-Control": "public, max-age=86400"},
        )


def register_media_routes(api) -> None:
    api.add_resource(PresignedUpload, "/media/presigned-upload")
    api.add_resource(MediaObjectServe, "/media/object/<path:object_key>")
