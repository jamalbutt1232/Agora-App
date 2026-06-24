"""Verification and transactional email delivery with safe local dev fallback."""
from __future__ import annotations

import logging
import os
from typing import Any

from logic.app_config import mail_password, mail_username

logger = logging.getLogger(__name__)

_SIGNUP_EMAIL_ERROR = "Could not send verification email. Please try again later."
_RESET_EMAIL_ERROR = "Could not send reset code. Please try again later."


def _env_bool(name: str, default: str = "false") -> bool:
    return os.environ.get(name, default).lower() in ("1", "true", "yes", "on")


def smtp_configured() -> bool:
    """True when both SMTP username and password are set."""
    return bool((mail_username() or "").strip() and (mail_password() or "").strip())


def is_development_mode() -> bool:
    env = (os.environ.get("FLASK_ENV") or "").strip().lower()
    if env in ("development", "dev"):
        return True
    return _env_bool("FLASK_DEBUG")


def explicit_email_dev_fallback() -> bool:
    """Explicit opt-in flags (including legacy SKIP_SIGNUP_EMAIL)."""
    return (
        _env_bool("EMAIL_DEV_FALLBACK")
        or _env_bool("DISABLE_EMAIL_SEND")
        or _env_bool("SKIP_SIGNUP_EMAIL")
    )


def should_use_dev_email_fallback() -> bool:
    """
    When True, verification codes are printed to the server terminal instead of
    failing signup when SMTP is missing or delivery errors occur.
    """
    if explicit_email_dev_fallback():
        return True
    if is_development_mode():
        return True
    flask_env = (os.environ.get("FLASK_ENV") or "development").strip().lower()
    if flask_env != "production" and not smtp_configured():
        return True
    return False


def log_dev_email_fallback(*, to: str, code: int | str, subject: str) -> None:
    """Print verification message to terminal — never log SMTP secrets."""
    print(
        "[DEV EMAIL FALLBACK]\n"
        f"Subject: {subject}\n"
        f"To: {to}\n"
        f"Verification code: {code}",
        flush=True,
    )


def _safe_send_error(exc: Exception, *, context: str) -> None:
    logger.warning(
        "Email delivery failed (%s): %s",
        context,
        type(exc).__name__,
    )


def deliver_verification_email(
    mail_instance: Any,
    app: Any,
    *,
    to: str,
    subject: str,
    code: int | str,
    context: str = "signup",
) -> tuple[bool, str | None]:
    """
    Send a verification code email or use dev terminal fallback.

    Returns (success, user_safe_error_message). Never exposes the code in errors.
    """
    body = f"code = {code}"
    sender = app.config.get("MAIL_USERNAME") or mail_username() or "noreply@localhost"

    if should_use_dev_email_fallback():
        if not smtp_configured():
            log_dev_email_fallback(to=to, code=code, subject=subject)
            return True, None
        try:
            mail_instance.send_message(
                subject,
                sender=sender,
                recipients=[to],
                body=body,
            )
            return True, None
        except Exception as exc:
            _safe_send_error(exc, context=context)
            log_dev_email_fallback(to=to, code=code, subject=subject)
            return True, None

    if not smtp_configured():
        logger.error("SMTP not configured (%s) and dev fallback disabled", context)
        return False, _SIGNUP_EMAIL_ERROR if context == "signup" else _RESET_EMAIL_ERROR

    try:
        mail_instance.send_message(
            subject,
            sender=sender,
            recipients=[to],
            body=body,
        )
        return True, None
    except Exception as exc:
        _safe_send_error(exc, context=context)
        return False, _SIGNUP_EMAIL_ERROR if context == "signup" else _RESET_EMAIL_ERROR
