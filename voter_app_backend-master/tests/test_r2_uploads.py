"""Unit tests for R2 upload validation and presign helpers."""
import os

import pytest

from logic.r2_uploads import (
    R2UploadError,
    build_object_key,
    create_presigned_image_upload,
    extension_from_file_name,
    is_allowed_public_picture_url,
    normalize_content_type,
    sanitize_folder,
    validate_file_size,
)


def test_normalize_content_type_accepts_jpeg_png_webp():
    assert normalize_content_type("image/jpeg") == "image/jpeg"
    assert normalize_content_type("image/png") == "image/png"
    assert normalize_content_type("image/webp") == "image/webp"


def test_normalize_content_type_rejects_gif():
    with pytest.raises(R2UploadError):
        normalize_content_type("image/gif")


def test_extension_must_match_type():
    with pytest.raises(R2UploadError):
        extension_from_file_name("photo.gif")


def test_sanitize_folder_rejects_traversal():
    with pytest.raises(R2UploadError):
        sanitize_folder("../profiles")
    assert sanitize_folder("profiles") == "profiles"


def test_validate_file_size_max():
    validate_file_size(1024)
    with pytest.raises(R2UploadError):
        validate_file_size(6 * 1024 * 1024)


def test_build_object_key_uses_folder_and_uuid():
    key = build_object_key("avatars", "png")
    assert key.startswith("avatars/")
    assert key.endswith(".png")


def test_public_url_for_key_uses_api_proxy(monkeypatch):
    monkeypatch.setenv("PUBLIC_API_BASE_URL", "https://api.example.com")
    monkeypatch.setenv("R2_PROFILE_URLS_VIA_API", "true")
    monkeypatch.setenv("R2_PUBLIC_URL", "https://cdn.example.com")

    from importlib import reload
    import logic.app_config as app_config
    import logic.r2_uploads as r2_uploads

    reload(app_config)
    reload(r2_uploads)

    url = r2_uploads.public_url_for_key("profiles/abc.jpg")
    assert url == "https://api.example.com/media/object/profiles/abc.jpg"
    assert r2_uploads.is_allowed_public_picture_url(url)


def test_is_allowed_public_picture_url(monkeypatch):
    monkeypatch.setenv("R2_PUBLIC_URL", "https://cdn.example.com")
    monkeypatch.setenv("S3_PUBLIC_BASE_URL", "https://legacy.example.com")
    from importlib import reload
    import logic.app_config as app_config
    import logic.r2_uploads as r2_uploads

    reload(app_config)
    reload(r2_uploads)

    assert r2_uploads.is_allowed_public_picture_url(
        "https://cdn.example.com/profiles/abc.jpg"
    )
    assert not r2_uploads.is_allowed_public_picture_url(
        "https://evil.example.com/x.jpg"
    )


def test_canonical_profile_picture_url_from_r2_endpoint(monkeypatch):
    monkeypatch.setenv("PUBLIC_API_BASE_URL", "http://153.92.210.215")
    monkeypatch.setenv("R2_PROFILE_URLS_VIA_API", "true")
    monkeypatch.setenv("R2_PUBLIC_URL", "https://acct.r2.cloudflarestorage.com")
    monkeypatch.setenv("R2_ENDPOINT", "https://acct.r2.cloudflarestorage.com")

    from importlib import reload
    import logic.app_config as app_config
    import logic.r2_uploads as r2_uploads

    reload(app_config)
    reload(r2_uploads)

    raw = "https://acct.r2.cloudflarestorage.com/profiles/abc-123.jpg"
    assert r2_uploads.is_allowed_public_picture_url(raw)
    assert r2_uploads.canonical_profile_picture_url(raw) == (
        "http://153.92.210.215/media/object/profiles/abc-123.jpg"
    )


def test_create_presigned_upload_not_configured(monkeypatch):
    import logic.r2_uploads as r2_uploads

    monkeypatch.setattr(r2_uploads, "r2_configured", lambda: False)

    with pytest.raises(r2_uploads.R2UploadError) as exc:
        r2_uploads.create_presigned_image_upload(
            file_name="a.jpg",
            file_type="image/jpeg",
            folder="profiles",
        )
    assert exc.value.status_code == 503


def test_create_presigned_upload_success(monkeypatch):
    monkeypatch.setenv("R2_ACCESS_KEY_ID", "test-key")
    monkeypatch.setenv("R2_SECRET_ACCESS_KEY", "test-secret")
    monkeypatch.setenv("R2_ENDPOINT", "https://example.r2.cloudflarestorage.com")
    monkeypatch.setenv("R2_BUCKET_NAME", "test-bucket")
    monkeypatch.setenv("R2_PUBLIC_URL", "https://cdn.example.com")
    monkeypatch.delenv("PUBLIC_API_BASE_URL", raising=False)
    monkeypatch.setenv("R2_PROFILE_URLS_VIA_API", "false")

    from importlib import reload
    import logic.app_config as app_config
    import logic.r2_uploads as r2_uploads

    reload(app_config)
    reload(r2_uploads)

    class FakeClient:
        def generate_presigned_url(self, *_args, **_kwargs):
            return "https://signed.example/upload"

    monkeypatch.setattr(r2_uploads, "get_r2_client", lambda: FakeClient())

    out = r2_uploads.create_presigned_image_upload(
        file_name="photo.jpg",
        file_type="image/jpeg",
        folder="profiles",
        file_size=1200,
    )
    assert out["uploadUrl"] == "https://signed.example/upload"
    assert out["key"].startswith("profiles/")
    assert out["publicUrl"].startswith("https://cdn.example.com/profiles/")
