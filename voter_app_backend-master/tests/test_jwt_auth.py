"""JWT helper unit tests."""
import os

import jwt
import pytest

os.environ.setdefault("JWT_SECRET", "test-jwt-secret-for-pytest-only")

from logic.jwt_auth import decode_citizen_user_id  # noqa: E402
from logic.app_config import jwt_secret  # noqa: E402


def test_decode_citizen_user_id_success():
    token = jwt.encode({"userID": 42}, jwt_secret(), algorithm="HS256")
    token_str = token if isinstance(token, str) else token.decode("utf-8")
    assert decode_citizen_user_id(token_str) == 42


def test_decode_citizen_user_id_missing():
    with pytest.raises(ValueError, match="missing"):
        decode_citizen_user_id("")


def test_decode_citizen_user_id_rejects_admin_token():
    token = jwt.encode(
        {"userID": 1, "adminToken": True},
        jwt_secret(),
        algorithm="HS256",
    )
    token_str = token if isinstance(token, str) else token.decode("utf-8")
    with pytest.raises(ValueError, match="not a citizen"):
        decode_citizen_user_id(token_str)
