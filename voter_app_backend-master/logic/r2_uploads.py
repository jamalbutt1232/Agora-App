"""Cloudflare R2 (S3-compatible) presigned uploads — credentials from `.env` only."""
from __future__ import annotations

import re
import uuid
from pathlib import Path
from typing import Any

import boto3
from botocore.exceptions import BotoCoreError, ClientError

from logic.app_config import (
    public_api_base_url,
    r2_access_key_id,
    r2_bucket_name,
    r2_endpoint,
    r2_profile_urls_via_api,
    r2_public_url,
    r2_secret_access_key,
    r2_token,
    s3_public_base_url,
)

ALLOWED_IMAGE_TYPES: dict[str, str] = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}

ALLOWED_EXTENSIONS = frozenset({"jpg", "jpeg", "png", "webp"})
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
PRESIGNED_TTL_SECONDS = 3600
_FOLDER_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{0,63}$")
_PROFILE_OBJECT_KEY_RE = re.compile(
    r"(profiles/[a-f0-9-]+\.(?:jpg|jpeg|png|webp))",
    re.IGNORECASE,
)
_MEDIA_OBJECT_KEY_RE = re.compile(
    r"((?:profiles|politicians)/[a-z0-9-]+\.(?:jpg|jpeg|png|webp)|PF-\d+\.(?:jpg|jpeg|png|webp))",
    re.IGNORECASE,
)


class R2UploadError(Exception):
    """Validation or presign failure with HTTP status hint."""

    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.status_code = status_code


def r2_configured() -> bool:
    return bool(
        r2_access_key_id()
        and r2_secret_access_key()
        and r2_endpoint()
        and r2_bucket_name()
        and r2_public_url()
    )


def get_r2_client():
    if not r2_configured():
        return None
    kwargs: dict[str, Any] = {
        "service_name": "s3",
        "endpoint_url": r2_endpoint(),
        "aws_access_key_id": r2_access_key_id(),
        "aws_secret_access_key": r2_secret_access_key(),
        "region_name": "auto",
    }
    token = r2_token()
    if token:
        kwargs["aws_session_token"] = token
    return boto3.client(**kwargs)


def normalize_content_type(file_type: str) -> str:
    raw = (file_type or "").strip().lower()
    if raw in ALLOWED_IMAGE_TYPES:
        if raw == "image/jpg":
            return "image/jpeg"
        return raw
    raise R2UploadError("Unsupported fileType; allowed: image/jpeg, image/png, image/webp")


def extension_from_file_name(file_name: str) -> str:
    name = (file_name or "").strip().lower()
    if not name or "." not in name:
        raise R2UploadError("fileName must include a file extension")
    ext = name.rsplit(".", 1)[-1]
    if ext not in ALLOWED_EXTENSIONS:
        raise R2UploadError("Unsupported fileName extension; allowed: jpg, png, webp")
    return "jpg" if ext == "jpeg" else ext


def sanitize_folder(folder: str) -> str:
    value = (folder or "").strip().lower()
    if not value or not _FOLDER_RE.fullmatch(value):
        raise R2UploadError(
            "Invalid folder; use 1–64 lowercase letters, digits, hyphen, or underscore"
        )
    return value


def validate_file_size(file_size: int | None) -> None:
    if file_size is None:
        return
    try:
        size = int(file_size)
    except (TypeError, ValueError) as exc:
        raise R2UploadError("fileSize must be a positive integer") from exc
    if size <= 0:
        raise R2UploadError("fileSize must be greater than zero")
    if size > MAX_IMAGE_BYTES:
        raise R2UploadError(
            f"fileSize exceeds maximum of {MAX_IMAGE_BYTES} bytes (5 MB)"
        )


def build_object_key(folder: str, extension: str) -> str:
    ext = extension.lower()
    if ext == "jpeg":
        ext = "jpg"
    return f"{folder}/{uuid.uuid4()}.{ext}"


def request_public_api_base_url() -> str:
    """Configured PUBLIC_API_BASE_URL, or derive from the current Flask request."""
    configured = public_api_base_url()
    if configured:
        return configured
    try:
        from flask import has_request_context, request

        if not has_request_context():
            return ""
        proto = (
            request.headers.get("X-Forwarded-Proto", request.scheme) or "http"
        ).split(",")[0].strip()
        host = (
            request.headers.get("X-Forwarded-Host")
            or request.headers.get("Host")
            or request.host
        ).split(",")[0].strip()
        if host:
            return f"{proto}://{host}".rstrip("/")
    except Exception:
        pass
    return ""


def resolve_public_api_base_url(api_base_override: str | None = None) -> str:
    override = (api_base_override or "").strip().rstrip("/")
    if override:
        return override
    return public_api_base_url()


def extract_profile_object_key(url: str) -> str | None:
    """Pull `profiles/<uuid>.<ext>` from API proxy, R2, or legacy picture URLs."""
    trimmed = (url or "").strip()
    if not trimmed:
        return None
    match = _PROFILE_OBJECT_KEY_RE.search(trimmed)
    if not match:
        return None
    key = match.group(1)
    if key.lower().endswith(".jpeg"):
        return f"{key[:-5]}.jpg"
    return key


def extract_media_object_key(url: str) -> str | None:
    """Extract R2 object key for profiles/, politicians/, or PF-<id>.<ext> URLs."""
    trimmed = (url or "").strip()
    if not trimmed:
        return None
    if re.fullmatch(r"PF-\d+\.(?:jpg|jpeg|png|webp)", trimmed, re.IGNORECASE):
        return trimmed
    match = _MEDIA_OBJECT_KEY_RE.search(trimmed)
    if not match:
        return None
    key = match.group(1)
    if key.lower().endswith(".jpeg"):
        return f"{key[:-5]}.jpg"
    return key


def public_url_for_key(
    object_key: str,
    api_base_override: str | None = None,
) -> str:
    key = (object_key or "").lstrip("/")
    api_base = resolve_public_api_base_url(api_base_override)
    if r2_profile_urls_via_api() and api_base:
        return f"{api_base.rstrip('/')}/media/object/{key}"
    base = r2_public_url().rstrip("/")
    return f"{base}/{key}"


def canonical_profile_picture_url(
    url: str,
    api_base_override: str | None = None,
) -> str:
    """Store/display profile photos via the API proxy when the bucket is private."""
    trimmed = (url or "").strip()
    if not trimmed:
        return trimmed
    api_base = resolve_public_api_base_url(
        api_base_override or request_public_api_base_url(),
    )
    if r2_profile_urls_via_api() and api_base:
        key = extract_media_object_key(trimmed)
        if key:
            return f"{api_base.rstrip('/')}/media/object/{key}"
    return trimmed


def is_allowed_public_picture_url(
    url: str,
    api_base_override: str | None = None,
) -> bool:
    """Accept URLs under API media proxy, R2 public base, or legacy S3."""
    trimmed = (url or "").strip()
    if not trimmed.startswith(("http://", "https://")):
        return False
    bases: list[str] = []
    api_base = resolve_public_api_base_url(
        api_base_override or request_public_api_base_url(),
    )
    if api_base:
        bases.append(f"{api_base.rstrip('/')}/media/object/")
    r2_base = r2_public_url().strip()
    if r2_base:
        bases.append(r2_base.rstrip("/"))
    endpoint = r2_endpoint().strip()
    if endpoint and endpoint not in bases:
        bases.append(endpoint.rstrip("/"))
    s3_base = s3_public_base_url().strip()
    if s3_base:
        bases.append(s3_base.rstrip("/"))
    if any(
        trimmed.startswith(base.rstrip("/") + "/") or trimmed == base.rstrip("/")
        for base in bases
        if base
    ):
        return True
    if r2_profile_urls_via_api() and extract_media_object_key(trimmed):
        return bool(api_base)
    return False


def create_presigned_image_upload(
    *,
    file_name: str,
    file_type: str,
    folder: str,
    file_size: int | None = None,
    api_base_override: str | None = None,
) -> dict[str, str]:
    """
    Validate image metadata and return presigned PUT URL + object metadata.
    Does not expose R2 credentials to callers.
    """
    content_type = normalize_content_type(file_type)
    ext_from_type = ALLOWED_IMAGE_TYPES[content_type]
    ext_from_name = extension_from_file_name(file_name)
    if ext_from_name != ext_from_type and not (
        ext_from_name == "jpg" and ext_from_type == "jpg"
    ):
        raise R2UploadError("fileName extension does not match fileType")

    safe_folder = sanitize_folder(folder)
    validate_file_size(file_size)

    if not r2_configured():
        raise R2UploadError("R2 uploads are not configured on the server", 503)

    object_key = build_object_key(safe_folder, ext_from_type)
    client = get_r2_client()
    if client is None:
        raise R2UploadError("R2 uploads are not configured on the server", 503)

    params: dict[str, Any] = {
        "Bucket": r2_bucket_name(),
        "Key": object_key,
        "ContentType": content_type,
    }
    # Do not bind ContentLength into the presigned URL — mobile pickers often
    # report a size that differs from the edited/compressed bytes, causing R2 400.

    try:
        upload_url = client.generate_presigned_url(
            "put_object",
            Params=params,
            ExpiresIn=PRESIGNED_TTL_SECONDS,
            HttpMethod="PUT",
        )
    except (BotoCoreError, ClientError) as exc:
        raise R2UploadError("Could not create presigned upload URL", 500) from exc

    return {
        "uploadUrl": upload_url,
        "key": object_key,
        "publicUrl": public_url_for_key(object_key, api_base_override),
    }


def upload_local_image_file(
    file_path: str | Path,
    *,
    folder: str = "politicians",
    api_base_override: str | None = None,
) -> dict[str, str]:
    """
    Server-side image upload for migrations/import scripts.

    Uploads bytes via R2 put_object and returns key + publicUrl
    (API proxy URL when R2_PROFILE_URLS_VIA_API is enabled).
    """
    path = Path(file_path)
    if not path.is_file():
        raise R2UploadError(f"Image file not found: {path}", 400)

    size = path.stat().st_size
    validate_file_size(size)

    ext = extension_from_file_name(path.name)
    content_type = "image/jpeg" if ext == "jpg" else f"image/{ext}"

    safe_folder = sanitize_folder(folder)
    if not r2_configured():
        raise R2UploadError("R2 uploads are not configured on the server", 503)

    client = get_r2_client()
    if client is None:
        raise R2UploadError("R2 uploads are not configured on the server", 503)

    object_key = build_object_key(safe_folder, ext)
    try:
        with path.open("rb") as fh:
            client.put_object(
                Bucket=r2_bucket_name(),
                Key=object_key,
                Body=fh,
                ContentType=content_type,
            )
    except (BotoCoreError, ClientError) as exc:
        raise R2UploadError("Could not upload image to R2", 500) from exc

    return {
        "key": object_key,
        "publicUrl": public_url_for_key(object_key, api_base_override=api_base_override),
        "contentType": content_type,
    }
