"""Shared login responses — prevent account enumeration via error messages."""
from __future__ import annotations

import logging

logger = logging.getLogger(__name__)

INVALID_CREDENTIALS_BODY = {"error": "invalid credentials"}
INVALID_CREDENTIALS_STATUS = 401

# bcrypt hash of a fixed dummy password — used only for timing mitigation.
DUMMY_BCRYPT_HASH = (
    "$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW"
)


def invalid_credentials_response():
    """Client-safe failed login response."""
    return dict(INVALID_CREDENTIALS_BODY), INVALID_CREDENTIALS_STATUS


def run_dummy_password_check(check_fn, password: str) -> None:
    """Run a password verify against a dummy hash to reduce timing leaks."""
    try:
        check_fn(DUMMY_BCRYPT_HASH, password)
    except Exception:
        pass


def check_bcrypt_password(stored: str, password: str) -> bool:
    import bcrypt

    if not (stored or "").strip():
        return False
    try:
        return bcrypt.checkpw(
            password.encode("utf-8"),
            stored.strip().encode("utf-8"),
        )
    except ValueError:
        return False
