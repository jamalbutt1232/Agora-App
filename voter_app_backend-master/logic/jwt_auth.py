"""JWT decorators shared by citizen and admin routes."""
from functools import wraps

import jwt
from flask import request

from logic.app_config import jwt_secret
from logic.request_payload import merged_payload


def bearer_token_from_request() -> str:
    auth_header = request.headers.get("Authorization") or ""
    parts = auth_header.split(" ")
    if len(parts) == 2:
        return parts[1]
    return ""


def decode_admin_id(auth_token: str | None = None) -> int | None:
    if auth_token is None:
        token = bearer_token_from_request().strip()
    else:
        token = auth_token.strip()
    if not token:
        raise ValueError("missing token")
    data = jwt.decode(token, jwt_secret(), algorithms=["HS256"])
    if not data.get("adminToken"):
        raise ValueError("not an admin token")
    admin_id = data.get("adminID")
    return int(admin_id) if admin_id is not None else None


def decode_politician_id(auth_token: str | None = None) -> int:
    if auth_token is None:
        token = bearer_token_from_request().strip()
    else:
        token = auth_token.strip()
    if not token:
        raise ValueError("missing token")
    data = jwt.decode(token, jwt_secret(), algorithms=["HS256"])
    if not data.get("politicianToken"):
        raise ValueError("not a politician token")
    return int(data["politicianID"])


def decode_citizen_user_id(auth_token: str | None = None) -> int:
    if auth_token is None:
        token = bearer_token_from_request().strip()
    else:
        token = auth_token.strip()
    if not token:
        raise ValueError("missing token")
    data = jwt.decode(token, jwt_secret(), algorithms=["HS256"])
    if data.get("adminToken") or data.get("politicianToken"):
        raise ValueError("not a citizen token")
    return int(data["userID"])


def citizen_token_required(f):
    """Citizen JWT only — rejects admin and politician tokens."""

    @wraps(f)
    def decorated(*args, **kwargs):
        auth_token = bearer_token_from_request()
        if not auth_token:
            return {"message": "Token is missing"}, 403
        try:
            decode_citizen_user_id(auth_token)
        except ValueError:
            return {"message": "Token is invalid"}, 403
        except Exception:
            return {"message": "Token is invalid"}, 403
        return f(*args, **kwargs)

    return decorated


def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization")
        auth_token = ""
        if auth_header:
            parts = auth_header.split(" ")
            if len(parts) == 2:
                auth_token = parts[1]
        if not auth_token:
            return {"message": "Token is missing"}, 403
        try:
            jwt.decode(auth_token, jwt_secret(), algorithms=["HS256"])
        except Exception:
            return {"message": "Token is invalid"}, 403
        return f(*args, **kwargs)

    return decorated


def verify_ownership(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization")
        try:
            auth_token = auth_header.split(" ")[1]
            tokenuserID = int(
                jwt.decode(auth_token, jwt_secret(), algorithms=["HS256"])[
                    "userID"
                ]
            )
            userID = int(merged_payload()["userID"])
            assert tokenuserID == userID
        except Exception:
            return {"message": "Token is invalid"}, 403
        return f(*args, **kwargs)

    return decorated


def admin_token_required(f):
    """Admin JWT must include adminToken=True."""

    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization")
        auth_token = ""
        if auth_header:
            parts = auth_header.split(" ")
            if len(parts) == 2:
                auth_token = parts[1]
        if not auth_token:
            return {"message": "Token is missing"}, 403
        try:
            data = jwt.decode(auth_token, jwt_secret(), algorithms=["HS256"])
            if not data.get("adminToken"):
                return {"message": "Token is invalid"}, 403
        except Exception:
            return {"message": "Token is invalid"}, 403
        return f(*args, **kwargs)

    return decorated


def politician_token_required(f):
    """Politician JWT must include politicianToken=True."""

    @wraps(f)
    def decorated(*args, **kwargs):
        auth_token = bearer_token_from_request()
        if not auth_token:
            return {"message": "Token is missing"}, 403
        try:
            data = jwt.decode(auth_token, jwt_secret(), algorithms=["HS256"])
            if not data.get("politicianToken"):
                return {"message": "Token is invalid"}, 403
        except Exception:
            return {"message": "Token is invalid"}, 403
        return f(*args, **kwargs)

    return decorated
