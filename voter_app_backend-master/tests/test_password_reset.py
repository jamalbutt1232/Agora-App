"""Password reset helpers — IP detection and rate limiter safety."""
from __future__ import annotations

from logic.password_reset import (
    RATE_LIMIT_UNAVAILABLE_ERROR,
    get_client_ip,
    safe_check_password_reset_rate_limit,
)


def test_get_client_ip_prefers_forwarded_for(app):
    with app.test_request_context(
        "/auth/requestReset",
        headers={"X-Forwarded-For": "203.0.113.1, 10.0.0.1"},
    ):
        assert get_client_ip() == "203.0.113.1"


def test_get_client_ip_uses_real_ip_header(app):
    with app.test_request_context(
        "/auth/requestReset",
        headers={"X-Real-IP": "198.51.100.10"},
    ):
        assert get_client_ip() == "198.51.100.10"


def test_get_client_ip_falls_back_to_remote_addr(app):
    with app.test_request_context("/auth/requestReset", environ_base={"REMOTE_ADDR": "127.0.0.1"}):
        assert get_client_ip() == "127.0.0.1"


def test_safe_check_rate_limit_survives_get_client_ip_failure(app, monkeypatch):
    from logic import password_reset as pr

    monkeypatch.setattr(pr, "get_client_ip", lambda: (_ for _ in ()).throw(RuntimeError("boom")))

    with app.test_request_context("/auth/requestReset"):
        allowed, reason, failed = safe_check_password_reset_rate_limit("user@example.com")

    assert allowed is False
    assert reason == "rate limiter error"
    assert failed is True


def test_request_reset_handler_returns_500_when_limiter_fails(client, monkeypatch):
    monkeypatch.setattr(
        "logic.userAuth.safe_check_password_reset_rate_limit",
        lambda _email: (False, "rate limiter error", True),
    )

    from tests.conftest import form_post

    r = form_post(client, "/auth/requestReset", {"email": "any@example.com"})
    assert r.status_code == 500
    assert r.get_json() == {"error": RATE_LIMIT_UNAVAILABLE_ERROR}
