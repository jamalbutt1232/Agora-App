"""Verify Google ID tokens and helpers for Google sign-in / profile completion."""
from __future__ import annotations

from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

from logic.app_config import google_web_client_id


class GoogleTokenError(Exception):
    """Raised when the Google ID token is missing, invalid, or not verified."""

    def __init__(self, message: str, status_code: int = 401):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def verify_google_id_token(raw_token: str) -> dict:
    """
    Verify a Google ID token and return the decoded payload.
    Never log or persist the raw token.
    """
    token = (raw_token or "").strip()
    if not token:
        raise GoogleTokenError("missing idToken", 400)

    try:
        audience = google_web_client_id()
    except RuntimeError as exc:
        raise GoogleTokenError("google auth not configured", 503) from exc

    try:
        payload = id_token.verify_oauth2_token(
            token,
            google_requests.Request(),
            audience,
        )
    except ValueError as exc:
        raise GoogleTokenError("invalid idToken", 401) from exc

    if not payload.get("email_verified"):
        raise GoogleTokenError("google email not verified", 401)

    email = (payload.get("email") or "").strip()
    sub = (payload.get("sub") or "").strip()
    if not email or not sub:
        raise GoogleTokenError("invalid idToken payload", 401)

    return {
        "googleId": sub,
        "email": email,
        "name": (payload.get("name") or "").strip() or email.split("@")[0],
        "picture": (payload.get("picture") or "").strip() or None,
        "email_verified": True,
    }


def user_needs_profile(row: dict) -> bool:
    """True when required citizen profile fields are missing for app use."""
    if row.get("cityID") is None:
        return True
    if row.get("provinceID") is None:
        return True
    age = row.get("age")
    if age is None:
        return True
    try:
        if int(age) < 18:
            return True
    except (TypeError, ValueError):
        return True
    gender = (row.get("gender") or "").strip()
    if not gender or gender.upper() == "U":
        return True
    return False


def session_payload_from_row(row: dict, token_str: str) -> dict:
    pic = (row.get("picture") or "").strip() or None
    return {
        "token": token_str,
        "email": row.get("email"),
        "uName": row["Uname"],
        "gender": row["gender"],
        "cityID": row["cityID"],
        "age": row["age"],
        "premiumUser": row["premiumUser"],
        "userID": row["userID"],
        "picture": pic,
        "needsProfile": user_needs_profile(row),
    }
