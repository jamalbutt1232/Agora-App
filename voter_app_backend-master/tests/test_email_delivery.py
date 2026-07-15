"""Unit tests for verification email delivery helpers."""
from __future__ import annotations

from unittest.mock import MagicMock

import pytest

from logic.email_delivery import (
    deliver_verification_email,
    should_use_dev_email_fallback,
    smtp_configured,
)


def test_fallback_requires_explicit_flag(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("EMAIL_DEV_FALLBACK", raising=False)
    monkeypatch.delenv("SKIP_SIGNUP_EMAIL", raising=False)
    monkeypatch.delenv("DISABLE_EMAIL_SEND", raising=False)
    monkeypatch.setenv("FLASK_ENV", "development")
    monkeypatch.setenv("MAIL_USERNAME", "")
    monkeypatch.setenv("MAIL_PASSWORD", "")
    assert smtp_configured() is False
    assert should_use_dev_email_fallback() is False


def test_fallback_when_explicitly_enabled(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("EMAIL_DEV_FALLBACK", "true")
    monkeypatch.setenv("FLASK_ENV", "development")
    monkeypatch.setenv("MAIL_USERNAME", "")
    monkeypatch.setenv("MAIL_PASSWORD", "")
    assert should_use_dev_email_fallback() is True


def test_production_never_enables_fallback(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("FLASK_ENV", "production")
    monkeypatch.setenv("EMAIL_DEV_FALLBACK", "true")
    assert should_use_dev_email_fallback() is False


def test_deliver_prints_code_only_with_explicit_fallback(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setenv("EMAIL_DEV_FALLBACK", "true")
    monkeypatch.setenv("FLASK_ENV", "development")
    monkeypatch.setenv("MAIL_USERNAME", "")
    monkeypatch.setenv("MAIL_PASSWORD", "")

    ok, err = deliver_verification_email(
        MagicMock(),
        MagicMock(),
        to="user@example.com",
        subject="Verification code for AGORA",
        code=123456,
        context="signup",
    )
    assert ok is True
    assert err is None
    out = capsys.readouterr().out
    assert "[DEV EMAIL FALLBACK]" in out
    assert "123456" in out


def test_deliver_without_smtp_or_fallback_fails(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setenv("FLASK_ENV", "development")
    monkeypatch.delenv("EMAIL_DEV_FALLBACK", raising=False)
    monkeypatch.delenv("SKIP_SIGNUP_EMAIL", raising=False)
    monkeypatch.delenv("DISABLE_EMAIL_SEND", raising=False)
    monkeypatch.setenv("MAIL_USERNAME", "")
    monkeypatch.setenv("MAIL_PASSWORD", "")

    ok, err = deliver_verification_email(
        MagicMock(),
        MagicMock(),
        to="user@example.com",
        subject="Verification code for AGORA",
        code=999999,
        context="signup",
    )
    assert ok is False
    assert err is not None
    assert "999999" not in (err or "")
    assert "[DEV EMAIL FALLBACK]" not in capsys.readouterr().out


def test_smtp_failure_surfaces_when_fallback_disabled(
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    from flask import Flask
    import smtplib

    monkeypatch.setenv("FLASK_ENV", "development")
    monkeypatch.setenv("EMAIL_DEV_FALLBACK", "false")
    monkeypatch.setenv("MAIL_DEBUG_LOG", "false")
    monkeypatch.delenv("SKIP_SIGNUP_EMAIL", raising=False)
    monkeypatch.delenv("DISABLE_EMAIL_SEND", raising=False)
    monkeypatch.setenv("MAIL_USERNAME", "user@example.com")
    monkeypatch.setenv("MAIL_PASSWORD", "secret-app-password")
    monkeypatch.setenv("MAIL_SERVER", "smtp.gmail.com")
    monkeypatch.setenv("MAIL_PORT", "465")
    monkeypatch.setenv("MAIL_USE_SSL", "true")
    monkeypatch.setenv("MAIL_USE_TLS", "false")

    mail = MagicMock()
    mail.send_message.side_effect = smtplib.SMTPAuthenticationError(
        534,
        b"5.7.9 Please log in with your web browser and then try again.",
    )
    app = Flask("email_fail_test")
    app.config["MAIL_DEFAULT_SENDER"] = "user@example.com"
    app.config["MAIL_USERNAME"] = "user@example.com"

    with caplog.at_level("ERROR"):
        ok, err = deliver_verification_email(
            mail,
            app,
            to="user@example.com",
            subject="Verification code for AGORA",
            code=111111,
            context="signup",
        )
    assert ok is False
    assert err is not None
    assert "secret-app-password" not in err
    assert "111111" not in err
    joined = "\n".join(r.getMessage() for r in caplog.records)
    assert "SMTPAuthenticationError" in joined
    assert "534" in joined
    assert "secret-app-password" not in joined
    assert "MAIL_SERVER" in joined or "smtp.gmail.com" in joined


def test_sync_refreshes_frozen_mail_password(monkeypatch: pytest.MonkeyPatch) -> None:
    from flask import Flask
    from flask_mail import Mail

    from logic.email_delivery import sync_mail_extension_from_env

    monkeypatch.setenv("JWT_SECRET", "test-jwt-secret-for-config")
    monkeypatch.setenv("MYSQL_PASS", "test-mysql-pass")
    monkeypatch.setenv("MAIL_SERVER", "smtp.gmail.com")
    monkeypatch.setenv("MAIL_PORT", "465")
    monkeypatch.setenv("MAIL_USE_SSL", "true")
    monkeypatch.setenv("MAIL_USE_TLS", "false")
    monkeypatch.setenv("MAIL_USERNAME", "user@example.com")
    monkeypatch.setenv("MAIL_PASSWORD", "oldpasswordoldpass")
    monkeypatch.setenv("MAIL_DEFAULT_SENDER", "user@example.com")

    app = Flask("mail_sync_test")
    from logic.app_config import apply_flask_config

    apply_flask_config(app)
    Mail(app)
    assert app.extensions["mail"].password == "oldpasswordoldpass"

    monkeypatch.setenv("MAIL_PASSWORD", "newpasswordnewpass")
    sync_mail_extension_from_env(app)
    assert app.config["MAIL_PASSWORD"] == "newpasswordnewpass"
    assert app.extensions["mail"].password == "newpasswordnewpass"
