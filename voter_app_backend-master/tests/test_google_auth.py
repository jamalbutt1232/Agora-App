"""Unit tests for Google ID token verification helpers."""
import os
from unittest.mock import patch

import pytest

os.environ.setdefault("JWT_SECRET", "test-jwt-secret-for-pytest")
os.environ.setdefault("MYSQL_PASS", "test")
os.environ.setdefault(
    "GOOGLE_WEB_CLIENT_ID",
    "test-client-id.apps.googleusercontent.com",
)

from logic.google_auth import (  # noqa: E402
    GoogleTokenError,
    user_needs_profile,
    verify_google_id_token,
)


def test_user_needs_profile_missing_fields():
    assert user_needs_profile({"cityID": None, "provinceID": 1, "age": 25, "gender": "m"})
    assert user_needs_profile({"cityID": 1, "provinceID": None, "age": 25, "gender": "m"})
    assert user_needs_profile({"cityID": 1, "provinceID": 1, "age": None, "gender": "m"})
    assert user_needs_profile({"cityID": 1, "provinceID": 1, "age": 17, "gender": "m"})
    assert user_needs_profile({"cityID": 1, "provinceID": 1, "age": 25, "gender": "U"})
    assert user_needs_profile({"cityID": 1, "provinceID": 1, "age": 25, "gender": ""})


def test_user_needs_profile_complete():
    assert not user_needs_profile(
        {"cityID": 1, "provinceID": 1, "age": 25, "gender": "m"}
    )


def test_verify_google_id_token_missing():
    with pytest.raises(GoogleTokenError) as exc:
        verify_google_id_token("")
    assert exc.value.status_code == 400


@patch("logic.google_auth.id_token.verify_oauth2_token")
def test_verify_google_id_token_unverified_email(mock_verify):
    mock_verify.return_value = {
        "sub": "gid123",
        "email": "a@b.com",
        "email_verified": False,
        "name": "Test",
    }
    with pytest.raises(GoogleTokenError) as exc:
        verify_google_id_token("fake-token")
    assert exc.value.status_code == 401


@patch("logic.google_auth.id_token.verify_oauth2_token")
def test_verify_google_id_token_success(mock_verify):
    mock_verify.return_value = {
        "sub": "gid123",
        "email": "user@example.com",
        "email_verified": True,
        "name": "Test User",
        "picture": "https://example.com/p.jpg",
    }
    out = verify_google_id_token("valid-token")
    assert out["googleId"] == "gid123"
    assert out["email"] == "user@example.com"
    assert out["email_verified"] is True
    mock_verify.assert_called_once()


@patch("logic.google_auth.id_token.verify_oauth2_token")
def test_verify_google_id_token_wrong_audience(mock_verify):
    mock_verify.side_effect = ValueError("Token has wrong audience")
    with pytest.raises(GoogleTokenError) as exc:
        verify_google_id_token("wrong-audience-token")
    assert exc.value.status_code == 401
