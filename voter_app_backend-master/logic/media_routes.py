"""Protected media upload routes (R2 presigned URLs)."""
from flask import request
from flask_restful import Resource

from logic.jwt_auth import token_required
from logic.r2_uploads import R2UploadError, create_presigned_image_upload


def _json_body() -> dict:
    data = request.get_json(silent=True)
    if isinstance(data, dict):
        return data
    return {}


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
                "exception": "fileName, fileType, and folder are required",
            }, 400

        try:
            if file_size is not None and file_size != "":
                file_size = int(file_size)
            else:
                file_size = None
        except (TypeError, ValueError):
            return {"error": "invalid fileSize", "exception": "fileSize must be an integer"}, 400

        try:
            result = create_presigned_image_upload(
                file_name=str(file_name),
                file_type=str(file_type),
                folder=str(folder),
                file_size=file_size,
            )
        except R2UploadError as exc:
            return {"error": str(exc), "exception": str(exc)}, exc.status_code

        return result, 200


def register_media_routes(api) -> None:
    api.add_resource(PresignedUpload, "/media/presigned-upload")
