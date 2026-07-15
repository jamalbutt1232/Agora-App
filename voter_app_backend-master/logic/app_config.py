"""Load secrets and service settings from environment (.env), not source code."""
from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

_BACKEND_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(_BACKEND_ROOT / ".env")


def _env(key: str, default: str | None = None) -> str:
    val = os.environ.get(key)
    if val is not None and str(val).strip() != "":
        return str(val).strip()
    if default is not None:
        return default
    raise RuntimeError(
        f"Missing environment variable {key}. Copy .env.example to .env and set it."
    )


def _env_bool(key: str, default: str = "false") -> bool:
    """Parse a truthy env flag (`1` / `true` / `yes` / `on`)."""
    return _env(key, default).lower() in ("1", "true", "yes", "on")


def jwt_secret() -> str:
    return _env("JWT_SECRET")


def google_web_client_id() -> str:
    """OAuth 2.0 Web client ID used to verify Google ID tokens (audience)."""
    return _env("GOOGLE_WEB_CLIENT_ID")


def mask_google_client_id_for_log(client_id: str) -> str:
    """Safe log form: first 8 + **** + last 4 chars."""
    v = (client_id or "").strip()
    if not v:
        return "(missing)"
    if len(v) <= 12:
        return "****"
    return f"{v[:8]}****{v[-4:]}"


def stripe_secret_key() -> str:
    return _env("STRIPE_SECRET_KEY", "")


def stripe_webhook_secret() -> str:
    return _env("STRIPE_WEBHOOK_SECRET", "")


def stripe_publishable_key() -> str:
    return _env("STRIPE_PUBLISHABLE_KEY", "")


def stripe_politician_fee_amount() -> int:
    """Participation fee in smallest currency unit (default €50.00 = 5000 cents)."""
    return int(_env("STRIPE_POLITICIAN_FEE_AMOUNT", "5000"))


def stripe_politician_fee_currency() -> str:
    return _env("STRIPE_POLITICIAN_FEE_CURRENCY", "eur").lower()


def web_portal_base_url() -> str:
    return _env("WEB_PORTAL_BASE_URL", "http://localhost:3000").rstrip("/")


def mobile_payment_success_url() -> str:
    """
    Stripe Checkout success redirect for mobile (deep link or HTTPS fallback).
    Must include {CHECKOUT_SESSION_ID} placeholder for Stripe substitution.
    """
    return _env(
        "MOBILE_PAYMENT_SUCCESS_URL",
        "votingapprn://politician/payment/success?session_id={CHECKOUT_SESSION_ID}",
    )


def mobile_payment_cancel_url() -> str:
    """Stripe Checkout cancel redirect for mobile."""
    return _env(
        "MOBILE_PAYMENT_CANCEL_URL",
        "votingapprn://politician/payment/cancel",
    )


def mobile_premium_success_url() -> str:
    return _env(
        "MOBILE_PREMIUM_SUCCESS_URL",
        "votingapprn://politician/premium/success?session_id={CHECKOUT_SESSION_ID}",
    )


def mobile_premium_cancel_url() -> str:
    return _env(
        "MOBILE_PREMIUM_CANCEL_URL",
        "votingapprn://politician/premium/cancel",
    )


def stripe_politician_premium_price_id() -> str:
    """Stripe Price ID for politician Premium subscription (recurring)."""
    return _env("STRIPE_POLITICIAN_PREMIUM_PRICE_ID", "")


def premium_min_bucket_size() -> int:
    return max(1, int(_env("PREMIUM_MIN_BUCKET_SIZE", "5")))


def mobile_app_scheme() -> str:
    return _env("MOBILE_APP_SCHEME", "votingapprn")


def allow_admin_mark_paid() -> bool:
    """Manual mark-paid bypass; defaults off. Set ALLOW_ADMIN_MARK_PAID=true only in trusted local/dev."""
    return _env_bool("ALLOW_ADMIN_MARK_PAID", "false")


def aws_access_key_id() -> str:
    return _env("AWS_ACCESS_KEY_ID", "")


def aws_secret_access_key() -> str:
    return _env("AWS_SECRET_ACCESS_KEY", "")


def s3_bucket_name() -> str:
    return _env("S3_BUCKET", "voterapp-pictures")


def s3_public_base_url() -> str:
    return _env(
        "S3_PUBLIC_BASE_URL",
        "https://voterapp-pictures.s3.us-east-2.amazonaws.com",
    ).rstrip("/")


def r2_access_key_id() -> str:
    return _env("R2_ACCESS_KEY_ID", "")


def r2_secret_access_key() -> str:
    return _env("R2_SECRET_ACCESS_KEY", "")


def r2_token() -> str:
    """Optional session token for temporary R2 credentials."""
    return _env("R2_TOKEN", "")


def r2_bucket_name() -> str:
    return _env("R2_BUCKET_NAME", "")


def r2_endpoint() -> str:
    """Jurisdiction-specific R2 S3 API endpoint (e.g. https://<account>.r2.cloudflarestorage.com)."""
    return _env("R2_ENDPOINT", "").rstrip("/")


def r2_public_url() -> str:
    """Public or custom domain base URL for readable object URLs."""
    return _env("R2_PUBLIC_URL", "").rstrip("/")


def public_api_base_url() -> str:
    """Base URL of this API as seen by clients (for /media/object/… profile URLs)."""
    return _env("PUBLIC_API_BASE_URL", "").rstrip("/")


def r2_profile_urls_via_api() -> bool:
    """When true, presigned uploads return PUBLIC_API_BASE_URL/media/object/… URLs."""
    return _env_bool("R2_PROFILE_URLS_VIA_API", "true")


def mail_server() -> str:
    return _env("MAIL_SERVER", "smtp.gmail.com")


def mail_port() -> int:
    return int(_env("MAIL_PORT", "465"))


def mail_use_ssl() -> bool:
    return _env_bool("MAIL_USE_SSL", "true")


def mail_use_tls() -> bool:
    return _env_bool("MAIL_USE_TLS", "false")


def mail_username() -> str:
    return _env("MAIL_USERNAME", "")


def mail_password() -> str:
    """
    SMTP password / Gmail App Password.
    Gmail displays App Passwords with spaces; strip spaces and wrapping quotes.
    """
    raw = _env("MAIL_PASSWORD", "").strip()
    if len(raw) >= 2 and raw[0] == raw[-1] and raw[0] in ("'", '"'):
        raw = raw[1:-1]
    return raw.replace(" ", "")


def mail_default_sender() -> str:
    """From address; defaults to MAIL_USERNAME when MAIL_DEFAULT_SENDER is unset."""
    return _env("MAIL_DEFAULT_SENDER", mail_username())


def validate_mail_ssl_tls_config(
    *,
    use_ssl: bool | None = None,
    use_tls: bool | None = None,
    port: int | None = None,
) -> None:
    """
    Reject invalid SSL/TLS combinations. Does not rewrite caller settings.
    Never includes credentials in the error message.
    """
    ssl_on = mail_use_ssl() if use_ssl is None else bool(use_ssl)
    tls_on = mail_use_tls() if use_tls is None else bool(use_tls)
    resolved_port = mail_port() if port is None else int(port)

    if ssl_on and tls_on:
        raise RuntimeError(
            "Invalid mail configuration: MAIL_USE_SSL and MAIL_USE_TLS cannot both be true. "
            "Use port 465 with MAIL_USE_SSL=true and MAIL_USE_TLS=false, "
            "or port 587 with MAIL_USE_SSL=false and MAIL_USE_TLS=true."
        )

    if resolved_port == 465 and not ssl_on:
        raise RuntimeError(
            "Invalid mail configuration: port 465 requires MAIL_USE_SSL=true "
            "(and MAIL_USE_TLS=false)."
        )
    if resolved_port == 587 and not tls_on:
        raise RuntimeError(
            "Invalid mail configuration: port 587 requires MAIL_USE_TLS=true "
            "(and MAIL_USE_SSL=false)."
        )


def _first_env(*keys: str) -> str:
    """Return the first non-empty env var among `keys`."""
    for key in keys:
        val = os.environ.get(key)
        if val is not None and str(val).strip() != "":
            return str(val).strip()
    names = ", ".join(keys)
    raise RuntimeError(
        f"Missing MySQL configuration: set one of ({names}) in .env"
    )


def mysql_host() -> str:
    return _env("MYSQL_HOST", "127.0.0.1")


def mysql_port() -> int:
    return int(_env("MYSQL_PORT", "3306"))


def mysql_user() -> str:
    return _env("MYSQL_USER", "root")


def mysql_password() -> str:
    return _env("MYSQL_PASS")


def mysql_database() -> str:
    return _env("MYSQL_DB", "voterApp")


def mysql_pool_name() -> str:
    return _env("MYSQL_POOL_NAME", "mysql_pool")


def mysql_pool_size() -> int:
    return int(_env("MYSQL_POOL_SIZE", "8"))


def mysql_autocommit() -> bool:
    return _env_bool("MYSQL_AUTOCOMMIT", "true")


def mysql_charset() -> str:
    return _env("MYSQL_CHARSET", "utf8mb4")


def mysql_collation() -> str:
    return _env("MYSQL_COLLATION", "utf8mb4_0900_ai_ci")


def mysql_pool_reset_session() -> bool:
    return _env_bool("MYSQL_POOL_RESET_SESSION", "false")


def apply_mysql_config(app: Any) -> None:
    """MySQL pool settings for Flask (`flask_mysqlpool_compat.MySQLPool`)."""
    app.config["MYSQL_HOST"] = mysql_host()
    app.config["MYSQL_PORT"] = mysql_port()
    app.config["MYSQL_USER"] = mysql_user()
    app.config["MYSQL_PASS"] = mysql_password()
    app.config["MYSQL_DB"] = mysql_database()
    app.config["MYSQL_POOL_NAME"] = mysql_pool_name()
    app.config["MYSQL_POOL_SIZE"] = mysql_pool_size()
    app.config["MYSQL_AUTOCOMMIT"] = mysql_autocommit()
    app.config["MYSQL_CHARSET"] = mysql_charset()
    app.config["MYSQL_COLLATION"] = mysql_collation()
    app.config["MYSQL_POOL_RESET_SESSION"] = mysql_pool_reset_session()


def webhook_mysql_connector_config() -> dict:
    """
  Legacy MySQL connection dict for standalone Stripe workers.
  Uses `WEBHOOK_MYSQL_*` when set, otherwise the same `MYSQL_*` vars as the API.
  """
    port_raw = os.environ.get("WEBHOOK_MYSQL_PORT") or os.environ.get("MYSQL_PORT")
    port = int(port_raw.strip()) if port_raw and str(port_raw).strip() else mysql_port()
    return {
        "host": _first_env("WEBHOOK_MYSQL_HOST", "MYSQL_HOST"),
        "user": _first_env("WEBHOOK_MYSQL_USER", "MYSQL_USER"),
        "password": _first_env("WEBHOOK_MYSQL_PASSWORD", "MYSQL_PASS"),
        "database": _first_env("WEBHOOK_MYSQL_DATABASE", "MYSQL_DB"),
        "port": port,
    }


def apply_flask_config(app: Any) -> None:
    """Apply shared config keys onto a Flask app instance (from `.env` only)."""
    apply_mysql_config(app)
    app.config["SECRET_KEY_JWT"] = jwt_secret()
    app.config["S3_BUCKET"] = s3_bucket_name()
    app.config["S3_KEY"] = aws_access_key_id()
    app.config["S3_SECRET"] = aws_secret_access_key()
    app.config["S3_LOCATION"] = s3_public_base_url()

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
