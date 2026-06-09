"""Password reset helpers — explicit email feedback allowed; rate limiting."""
from __future__ import annotations

import logging
import time

from flask import request

logger = logging.getLogger(__name__)

PASSWORD_RESET_SUCCESS_MESSAGE = "A reset code has been sent to your email."
PASSWORD_RESET_NOT_FOUND_ERROR = "No account exists with this email."
RATE_LIMIT_ERROR = "too many requests"
RATE_LIMIT_UNAVAILABLE_ERROR = "unable to process request"

_MAX_PER_IP_PER_HOUR = 10
_MAX_PER_EMAIL_PER_HOUR = 5
_ip_attempts: dict[str, list[float]] = {}
_email_attempts: dict[str, list[float]] = {}


def get_client_ip() -> str:
    forwarded_for = request.headers.get("X-Forwarded-For", "")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()

    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip.strip()

    return request.remote_addr or "unknown"


def _prune_attempts(attempts: list[float], window_start: float) -> list[float]:
    return [t for t in attempts if t > window_start]


def check_password_reset_rate_limit(email: str) -> tuple[bool, str | None]:
    """Return (allowed, reason). Records this attempt when allowed."""
    now = time.time()
    window_start = now - 3600
    ip = get_client_ip()
    email_key = (email or "").strip().lower()

    ip_attempts = _prune_attempts(_ip_attempts.get(ip, []), window_start)
    email_attempts = _prune_attempts(_email_attempts.get(email_key, []), window_start)

    if len(ip_attempts) >= _MAX_PER_IP_PER_HOUR:
        return False, "ip rate limit exceeded"
    if email_key and len(email_attempts) >= _MAX_PER_EMAIL_PER_HOUR:
        return False, "email rate limit exceeded"

    ip_attempts.append(now)
    _ip_attempts[ip] = ip_attempts
    if email_key:
        email_attempts.append(now)
        _email_attempts[email_key] = email_attempts
    return True, None


def safe_check_password_reset_rate_limit(email: str) -> tuple[bool, str | None, bool]:
    """
    Return (allowed, reason, limiter_failed).
    limiter_failed=True means the check itself errored — caller should return 500.
    """
    try:
        allowed, reason = check_password_reset_rate_limit(email)
        return allowed, reason, False
    except Exception:
        logger.exception("Password reset rate limiter failed")
        return False, "rate limiter error", True


def password_reset_success_response():
    return {"message": PASSWORD_RESET_SUCCESS_MESSAGE}, 200


def password_reset_not_found_response():
    return {"error": PASSWORD_RESET_NOT_FOUND_ERROR}, 404
