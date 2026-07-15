"""Unit tests for mail / admin env helpers in logic.app_config."""
from __future__ import annotations

import pytest
from flask import Flask

from logic.app_config import (
    allow_admin_mark_paid,
    apply_flask_config,
    mail_default_sender,
    mail_password,
    mail_use_ssl,
    mail_use_tls,
    validate_mail_ssl_tls_config,
)


def _clear_mail_env(monkeypatch: pytest.MonkeyPatch) -> None:
    for key in (
        "MAIL_SERVER",
        "MAIL_PORT",
        "MAIL_USE_SSL",
        "MAIL_USE_TLS",
        "MAIL_USERNAME",
        "MAIL_PASSWORD",
        "MAIL_DEFAULT_SENDER",
        "ALLOW_ADMIN_MARK_PAID",
    ):
        monkeypatch.delenv(key, raising=False)


def test_mail_use_tls_true_is_respected(monkeypatch: pytest.MonkeyPatch) -> None:
    _clear_mail_env(monkeypatch)
    monkeypatch.setenv("MAIL_USE_TLS", "true")
    monkeypatch.setenv("MAIL_USE_SSL", "false")
    assert mail_use_tls() is True
    assert mail_use_ssl() is False


def test_mail_use_ssl_true_is_respected(monkeypatch: pytest.MonkeyPatch) -> None:
    _clear_mail_env(monkeypatch)
    monkeypatch.setenv("MAIL_USE_SSL", "true")
    monkeypatch.setenv("MAIL_USE_TLS", "false")
    assert mail_use_ssl() is True
    assert mail_use_tls() is False


def test_both_ssl_and_tls_raises_clear_error(monkeypatch: pytest.MonkeyPatch) -> None:
    _clear_mail_env(monkeypatch)
    monkeypatch.setenv("MAIL_USE_SSL", "true")
    monkeypatch.setenv("MAIL_USE_TLS", "true")
    with pytest.raises(RuntimeError, match="cannot both be true") as exc:
        validate_mail_ssl_tls_config()
    err = str(exc.value)
    assert "password" not in err.lower()
    assert "secret" not in err.lower()


def test_mail_default_sender_uses_configured_value(monkeypatch: pytest.MonkeyPatch) -> None:
    _clear_mail_env(monkeypatch)
    monkeypatch.setenv("MAIL_USERNAME", "user@example.com")
    monkeypatch.setenv("MAIL_DEFAULT_SENDER", "noreply@agora.example")
    assert mail_default_sender() == "noreply@agora.example"


def test_mail_default_sender_falls_back_to_username(monkeypatch: pytest.MonkeyPatch) -> None:
    _clear_mail_env(monkeypatch)
    monkeypatch.setenv("MAIL_USERNAME", "user@example.com")
    assert mail_default_sender() == "user@example.com"


def test_mail_password_strips_spaces_and_quotes(monkeypatch: pytest.MonkeyPatch) -> None:
    _clear_mail_env(monkeypatch)
    monkeypatch.setenv("MAIL_PASSWORD", '"abcd efgh ijkl mnop"')
    assert mail_password() == "abcdefghijklmnop"


def test_port_465_without_ssl_raises(monkeypatch: pytest.MonkeyPatch) -> None:
    _clear_mail_env(monkeypatch)
    monkeypatch.setenv("MAIL_PORT", "465")
    monkeypatch.setenv("MAIL_USE_SSL", "false")
    monkeypatch.setenv("MAIL_USE_TLS", "false")
    with pytest.raises(RuntimeError, match="port 465"):
        validate_mail_ssl_tls_config()


def test_port_587_without_tls_raises(monkeypatch: pytest.MonkeyPatch) -> None:
    _clear_mail_env(monkeypatch)
    monkeypatch.setenv("MAIL_PORT", "587")
    monkeypatch.setenv("MAIL_USE_SSL", "false")
    monkeypatch.setenv("MAIL_USE_TLS", "false")
    with pytest.raises(RuntimeError, match="port 587"):
        validate_mail_ssl_tls_config()


def test_allow_admin_mark_paid_defaults_to_false(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("ALLOW_ADMIN_MARK_PAID", raising=False)
    assert allow_admin_mark_paid() is False


def test_valid_port_465_ssl_config_applied(monkeypatch: pytest.MonkeyPatch) -> None:
    _clear_mail_env(monkeypatch)
    monkeypatch.setenv("JWT_SECRET", "test-jwt-secret-for-config")
    monkeypatch.setenv("MYSQL_PASS", "test-mysql-pass")
    monkeypatch.setenv("MAIL_SERVER", "smtp.gmail.com")
    monkeypatch.setenv("MAIL_PORT", "465")
    monkeypatch.setenv("MAIL_USE_SSL", "true")
    monkeypatch.setenv("MAIL_USE_TLS", "false")
    monkeypatch.setenv("MAIL_USERNAME", "user@example.com")
    monkeypatch.setenv("MAIL_PASSWORD", "app-password-secret")
    monkeypatch.setenv("MAIL_DEFAULT_SENDER", "user@example.com")

    app = Flask("mail_cfg_465")
    apply_flask_config(app)
    assert app.config["MAIL_PORT"] == 465
    assert app.config["MAIL_USE_SSL"] is True
    assert app.config["MAIL_USE_TLS"] is False
    assert app.config["MAIL_DEFAULT_SENDER"] == "user@example.com"
    assert app.config["MAIL_PASSWORD"] == "app-password-secret"


def test_valid_port_587_tls_config_applied(monkeypatch: pytest.MonkeyPatch) -> None:
    _clear_mail_env(monkeypatch)
    monkeypatch.setenv("JWT_SECRET", "test-jwt-secret-for-config")
    monkeypatch.setenv("MYSQL_PASS", "test-mysql-pass")
    monkeypatch.setenv("MAIL_SERVER", "smtp.gmail.com")
    monkeypatch.setenv("MAIL_PORT", "587")
    monkeypatch.setenv("MAIL_USE_SSL", "false")
    monkeypatch.setenv("MAIL_USE_TLS", "true")
    monkeypatch.setenv("MAIL_USERNAME", "user@example.com")
    monkeypatch.setenv("MAIL_PASSWORD", "app-password-secret")

    app = Flask("mail_cfg_587")
    apply_flask_config(app)
    assert app.config["MAIL_PORT"] == 587
    assert app.config["MAIL_USE_SSL"] is False
    assert app.config["MAIL_USE_TLS"] is True
    assert app.config["MAIL_DEFAULT_SENDER"] == "user@example.com"


def test_apply_flask_config_rejects_ssl_and_tls_both_true(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _clear_mail_env(monkeypatch)
    monkeypatch.setenv("JWT_SECRET", "test-jwt-secret-for-config")
    monkeypatch.setenv("MYSQL_PASS", "test-mysql-pass")
    monkeypatch.setenv("MAIL_USE_SSL", "true")
    monkeypatch.setenv("MAIL_USE_TLS", "true")
    app = Flask("mail_cfg_bad")
    with pytest.raises(RuntimeError, match="cannot both be true"):
        apply_flask_config(app)
