"""Verification and transactional email delivery with safe local dev fallback."""
from __future__ import annotations

import logging
import os
import smtplib
from typing import Any

from logic.app_config import (
    mail_default_sender,
    mail_password,
    mail_port,
    mail_server,
    mail_use_ssl,
    mail_use_tls,
    mail_username,
)

logger = logging.getLogger(__name__)

_SIGNUP_EMAIL_ERROR = (
    "Could not send verification email. Please try again later."
)
_RESET_EMAIL_ERROR = "Could not send reset code. Please try again later."


def _env_bool(name: str, default: str = "false") -> bool:
    return os.environ.get(name, default).lower() in ("1", "true", "yes", "on")


def smtp_configured() -> bool:
    """True when both SMTP username and password are set."""
    return bool((mail_username() or "").strip() and (mail_password() or "").strip())


def is_production_mode() -> bool:
    env = (os.environ.get("FLASK_ENV") or "").strip().lower()
    return env == "production"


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
    When True, verification codes may be printed to the server terminal if SMTP
    is unavailable or delivery fails.

    Requires an explicit opt-in (`EMAIL_DEV_FALLBACK` / legacy aliases).
    Never enabled in production (`FLASK_ENV=production`), even if flags are set.

    Set EMAIL_DEV_FALLBACK=false when testing real SMTP so failures are not masked.
    """
    if is_production_mode():
        return False
    return explicit_email_dev_fallback()


def mail_config_snapshot(app: Any | None = None) -> dict[str, Any]:
    """Safe mail config for logs — never includes the password value."""
    cfg = getattr(app, "config", None) if app is not None else None

    def _pick(key: str, fallback: Any) -> Any:
        if cfg is not None and key in cfg and cfg.get(key) is not None:
            return cfg.get(key)
        return fallback

    password = ""
    if cfg is not None:
        password = str(cfg.get("MAIL_PASSWORD") or "")
    if not password:
        password = mail_password() or ""

    username = str(_pick("MAIL_USERNAME", mail_username()) or "")
    sender = str(_pick("MAIL_DEFAULT_SENDER", mail_default_sender()) or "")
    return {
        "MAIL_SERVER": str(_pick("MAIL_SERVER", mail_server()) or ""),
        "MAIL_PORT": int(_pick("MAIL_PORT", mail_port()) or 0),
        "MAIL_USE_SSL": bool(_pick("MAIL_USE_SSL", mail_use_ssl())),
        "MAIL_USE_TLS": bool(_pick("MAIL_USE_TLS", mail_use_tls())),
        "MAIL_USERNAME": username,
        "MAIL_DEFAULT_SENDER": sender,
        "MAIL_PASSWORD_SET": bool(password.strip()),
        "MAIL_PASSWORD_LENGTH": len(password.replace(" ", "")),
        "SENDER_MATCHES_USERNAME": sender.strip().lower() == username.strip().lower(),
        "smtp_configured": smtp_configured(),
    }


def log_mail_config_snapshot(
    app: Any | None = None,
    *,
    reason: str = "startup",
) -> None:
    """Temporary/ops debug — prints mail transport settings without secrets."""
    snap = mail_config_snapshot(app)
    mail_ext_ok = False
    if app is not None:
        try:
            mail_ext_ok = app.extensions.get("mail") is not None
        except Exception:
            mail_ext_ok = False

    logger.info(
        "Mail config (%s): server=%s port=%s ssl=%s tls=%s username=%s "
        "sender=%s password_set=%s password_length=%s sender_matches_username=%s "
        "mail_extension_initialized=%s",
        reason,
        snap["MAIL_SERVER"],
        snap["MAIL_PORT"],
        snap["MAIL_USE_SSL"],
        snap["MAIL_USE_TLS"],
        snap["MAIL_USERNAME"],
        snap["MAIL_DEFAULT_SENDER"],
        snap["MAIL_PASSWORD_SET"],
        snap["MAIL_PASSWORD_LENGTH"],
        snap["SENDER_MATCHES_USERNAME"],
        mail_ext_ok,
    )
    # Also print for local terminals where logging may not be configured.
    print(
        "[MAIL DEBUG]\n"
        f"  reason={reason}\n"
        f"  MAIL_SERVER={snap['MAIL_SERVER']}\n"
        f"  MAIL_PORT={snap['MAIL_PORT']}\n"
        f"  MAIL_USE_SSL={snap['MAIL_USE_SSL']}\n"
        f"  MAIL_USE_TLS={snap['MAIL_USE_TLS']}\n"
        f"  MAIL_USERNAME={snap['MAIL_USERNAME']}\n"
        f"  MAIL_DEFAULT_SENDER={snap['MAIL_DEFAULT_SENDER']}\n"
        f"  MAIL_PASSWORD_SET={snap['MAIL_PASSWORD_SET']}\n"
        f"  MAIL_PASSWORD_LENGTH={snap['MAIL_PASSWORD_LENGTH']}\n"
        f"  mail_extension_initialized={mail_ext_ok}",
        flush=True,
    )


def sync_mail_extension_from_env(app: Any) -> None:
    """
    Re-apply live env credentials onto Flask app.config and Flask-Mail state.

    Flask-Mail copies MAIL_* into `app.extensions['mail']` once at init.
    If the process picked up bad credentials first, or config drifted, SMTP auth
    keeps failing until the extension state is refreshed.
    """
    if app is None:
        return

    from logic.app_config import validate_mail_ssl_tls_config

    use_ssl = mail_use_ssl()
    use_tls = mail_use_tls()
    port = mail_port()
    validate_mail_ssl_tls_config(use_ssl=use_ssl, use_tls=use_tls, port=port)

    app.config.update(
        MAIL_SERVER=mail_server(),
        MAIL_PORT=port,
        MAIL_USE_SSL=use_ssl,
        MAIL_USE_TLS=use_tls,
        MAIL_USERNAME=mail_username(),
        MAIL_PASSWORD=mail_password(),
        MAIL_DEFAULT_SENDER=mail_default_sender(),
    )
    if _env_bool("MAIL_DEBUG"):
        app.config["MAIL_DEBUG"] = 1

    state = app.extensions.get("mail") if getattr(app, "extensions", None) else None
    if state is None:
        return

    # Update the frozen _Mail state Flask-Mail uses for SMTP_SSL / login.
    state.server = app.config.get("MAIL_SERVER", state.server)
    state.port = app.config.get("MAIL_PORT", state.port)
    state.use_ssl = bool(app.config.get("MAIL_USE_SSL", False))
    state.use_tls = bool(app.config.get("MAIL_USE_TLS", False))
    state.username = app.config.get("MAIL_USERNAME")
    state.password = app.config.get("MAIL_PASSWORD")
    state.default_sender = app.config.get("MAIL_DEFAULT_SENDER")
    if _env_bool("MAIL_DEBUG"):
        state.debug = 1


def log_dev_email_fallback(*, to: str, code: int | str, subject: str) -> None:
    """Print verification message to terminal — never log SMTP secrets."""
    print(
        "[DEV EMAIL FALLBACK]\n"
        f"Subject: {subject}\n"
        f"To: {to}\n"
        f"Verification code: {code}",
        flush=True,
    )
    logger.warning(
        "DEV EMAIL FALLBACK used for %s (code printed to terminal only)",
        to,
    )


def _redact_secrets(message: str) -> str:
    text = message or ""
    for secret in (mail_password(), mail_username()):
        if secret and secret in text:
            text = text.replace(secret, "***")
    return text


def _smtp_error_details(exc: BaseException) -> dict[str, Any]:
    details: dict[str, Any] = {
        "exc_type": type(exc).__name__,
        "exc_message": _redact_secrets(str(exc)[:500]),
    }
    smtp_code = getattr(exc, "smtp_code", None)
    smtp_error = getattr(exc, "smtp_error", None)
    if smtp_code is not None:
        details["smtp_code"] = smtp_code
    if smtp_error is not None:
        if isinstance(smtp_error, (bytes, bytearray)):
            details["smtp_error"] = _redact_secrets(
                smtp_error.decode("utf-8", errors="replace")[:500]
            )
        else:
            details["smtp_error"] = _redact_secrets(str(smtp_error)[:500])
    return details


def _safe_send_error(exc: Exception, *, context: str, app: Any = None) -> None:
    """Log full SMTP failure context (no password) + stack trace."""
    details = _smtp_error_details(exc)
    snap = mail_config_snapshot(app)
    logger.error(
        "Email delivery failed (%s): type=%s message=%s smtp_code=%s smtp_error=%s "
        "config=%s",
        context,
        details.get("exc_type"),
        details.get("exc_message"),
        details.get("smtp_code"),
        details.get("smtp_error"),
        {
            k: snap[k]
            for k in (
                "MAIL_SERVER",
                "MAIL_PORT",
                "MAIL_USE_SSL",
                "MAIL_USE_TLS",
                "MAIL_USERNAME",
                "MAIL_DEFAULT_SENDER",
                "MAIL_PASSWORD_SET",
                "MAIL_PASSWORD_LENGTH",
                "SENDER_MATCHES_USERNAME",
            )
        },
        exc_info=True,
    )
    if isinstance(exc, smtplib.SMTPAuthenticationError):
        logger.error(
            "SMTPAuthenticationError hints (%s): confirm Gmail 2FA App Password "
            "(16 chars, no spaces), MAIL_USERNAME equals the Gmail account, "
            "restart the API after editing .env, and if Google returns 5.7.9 visit "
            "https://accounts.google.com/DisplayUnlockCaptcha then retry. "
            "Preferred Gmail modes: port 465 SSL, or port 587 STARTTLS.",
            context,
        )


def _resolve_sender(app: Any) -> str:
    configured = (mail_default_sender() or "").strip()
    if configured:
        return configured
    cfg = (app.config.get("MAIL_DEFAULT_SENDER") or "").strip() if app is not None else ""
    if cfg:
        return cfg
    user = (app.config.get("MAIL_USERNAME") if app is not None else None) or mail_username()
    return (user or "").strip() or "noreply@localhost"


def _send_with_context(
    mail_instance: Any,
    app: Any,
    *,
    subject: str,
    sender: str,
    to: str,
    body: str,
) -> None:
    """Send using the bound Flask app context so MAIL_* config is applied."""
    if app is not None:
        sync_mail_extension_from_env(app)
        with app.app_context():
            mail_instance.send_message(
                subject,
                sender=sender,
                recipients=[to],
                body=body,
            )
        return
    mail_instance.send_message(
        subject,
        sender=sender,
        recipients=[to],
        body=body,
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
    Send a verification code email or use explicit dev terminal fallback.

    Returns (success, user_safe_error_message). Never exposes the code in errors.
    When SMTP credentials exist, a real send is always attempted first.
    """
    body = f"Your AGORA verification code is: {code}"
    sender = _resolve_sender(app)
    user_err = _SIGNUP_EMAIL_ERROR if context == "signup" else _RESET_EMAIL_ERROR
    allow_fallback = should_use_dev_email_fallback()

    if _env_bool("MAIL_DEBUG_LOG", "true" if not is_production_mode() else "false"):
        log_mail_config_snapshot(app, reason=f"before_send:{context}")

    if smtp_configured():
        try:
            _send_with_context(
                mail_instance, app, subject=subject, sender=sender, to=to, body=body
            )
            logger.info("Verification email sent (%s) to=%s", context, to)
            return True, None
        except Exception as exc:
            _safe_send_error(exc, context=context, app=app)
            if allow_fallback:
                log_dev_email_fallback(to=to, code=code, subject=subject)
                return True, None
            return False, user_err

    if allow_fallback:
        log_dev_email_fallback(to=to, code=code, subject=subject)
        return True, None

    logger.error(
        "SMTP not configured (%s) and EMAIL_DEV_FALLBACK is disabled. Snapshot=%s",
        context,
        mail_config_snapshot(app),
    )
    return False, user_err
