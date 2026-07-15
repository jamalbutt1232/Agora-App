"""Citizen auth signup email fallback and GDPR consent tests."""
from __future__ import annotations

from unittest.mock import patch

import pytest

from logic.email_delivery import should_use_dev_email_fallback, smtp_configured
from tests.conftest import db_fetch_one, form_post


def _consent_fields(**overrides) -> dict:
    base = {
        "privacyAccepted": "1",
        "dataProcessingConsent": "1",
        "termsAccepted": "1",
        "notificationsConsent": "0",
    }
    base.update(overrides)
    return base


def _signup_body(email: str, sample_geo: dict) -> dict:
    return {
        "uName": "Auth Test User",
        "email": email,
        "cID": sample_geo["cityID"],
        "provinceID": sample_geo["provinceID"],
        "age": "25",
        "dob": "2000-01-15",
        "pass": "TestPass123!",
        "gender": "m",
        **_consent_fields(),
    }


class TestEmailDevFallback:
    def test_dev_fallback_requires_explicit_flag(self, monkeypatch):
        monkeypatch.delenv("EMAIL_DEV_FALLBACK", raising=False)
        monkeypatch.delenv("SKIP_SIGNUP_EMAIL", raising=False)
        monkeypatch.delenv("DISABLE_EMAIL_SEND", raising=False)
        monkeypatch.setenv("FLASK_ENV", "development")
        monkeypatch.setenv("MAIL_USERNAME", "")
        monkeypatch.setenv("MAIL_PASSWORD", "")
        assert smtp_configured() is False
        assert should_use_dev_email_fallback() is False

    def test_dev_fallback_when_explicitly_enabled(self, monkeypatch):
        monkeypatch.setenv("EMAIL_DEV_FALLBACK", "true")
        monkeypatch.setenv("FLASK_ENV", "development")
        monkeypatch.setenv("MAIL_USERNAME", "")
        monkeypatch.setenv("MAIL_PASSWORD", "")
        assert should_use_dev_email_fallback() is True

    def test_production_requires_smtp_without_fallback_flag(self, monkeypatch):
        monkeypatch.delenv("EMAIL_DEV_FALLBACK", raising=False)
        monkeypatch.delenv("SKIP_SIGNUP_EMAIL", raising=False)
        monkeypatch.delenv("DISABLE_EMAIL_SEND", raising=False)
        monkeypatch.setenv("FLASK_ENV", "production")
        monkeypatch.setenv("MAIL_USERNAME", "")
        monkeypatch.setenv("MAIL_PASSWORD", "")
        assert should_use_dev_email_fallback() is False


class TestSignupEmailDelivery:
    def test_signup_succeeds_with_email_dev_fallback_without_smtp(
        self, client, require_db, unique_email, sample_geo, monkeypatch, capsys
    ):
        monkeypatch.setenv("EMAIL_DEV_FALLBACK", "true")
        monkeypatch.setenv("MAIL_USERNAME", "")
        monkeypatch.setenv("MAIL_PASSWORD", "")
        monkeypatch.delenv("SKIP_SIGNUP_EMAIL", raising=False)

        email = unique_email
        r = form_post(client, "/auth/signup", _signup_body(email, sample_geo))
        assert r.status_code == 200, r.get_json()
        body = r.get_json()
        assert "vCode" not in body
        assert "verification" not in str(body).lower() or "rows affected" in body

        captured = capsys.readouterr()
        assert "[DEV EMAIL FALLBACK]" in captured.out
        assert email in captured.out
        assert "Verification code:" in captured.out

    def test_signup_without_consent_rejected(self, client, require_db, unique_email, sample_geo):
        r = form_post(
            client,
            "/auth/signup",
            {
                "uName": "No Consent",
                "email": unique_email,
                "cID": sample_geo["cityID"],
                "provinceID": sample_geo["provinceID"],
                "age": "25",
                "dob": "2000-01-15",
                "pass": "TestPass123!",
                "gender": "m",
            },
        )
        assert r.status_code == 400
        assert r.get_json().get("error") == "consent required"

    def test_signup_does_not_expose_verification_code_in_response(
        self, client, require_db, unique_email, sample_geo, monkeypatch
    ):
        monkeypatch.setenv("EMAIL_DEV_FALLBACK", "true")
        r = form_post(client, "/auth/signup", _signup_body(unique_email, sample_geo))
        assert r.status_code == 200
        assert "vCode" not in r.get_json()

    def test_signup_fails_in_production_when_smtp_send_fails(
        self, app, client, require_db, unique_email, sample_geo, monkeypatch
    ):
        monkeypatch.setenv("FLASK_ENV", "production")
        monkeypatch.delenv("EMAIL_DEV_FALLBACK", raising=False)
        monkeypatch.delenv("SKIP_SIGNUP_EMAIL", raising=False)
        monkeypatch.delenv("DISABLE_EMAIL_SEND", raising=False)
        monkeypatch.setenv("MAIL_USERNAME", "user@test.com")
        monkeypatch.setenv("MAIL_PASSWORD", "secret-not-logged")

        email = unique_email
        with patch(
            "logic.userAuth.deliver_verification_email",
            return_value=(False, "Could not send verification email. Please try again later."),
        ):
            r = form_post(client, "/auth/signup", _signup_body(email, sample_geo))

        assert r.status_code == 503
        body = r.get_json()
        err = body.get("error", "")
        assert "verification" in err.lower() or "email" in err.lower()
        assert body.get("code") == "email_send_failed"
        assert body.get("canResend") is True
        assert "secret" not in err.lower()
        assert "vCode" not in body

        row = db_fetch_one(app, "SELECT userID, verified FROM users WHERE email = %(email)s", {"email": email})
        assert row is not None
        assert int(row.get("verified") or 0) == 0

    def test_signup_succeeds_when_smtp_fails_but_dev_fallback_enabled(
        self, client, require_db, unique_email, sample_geo, monkeypatch, capsys
    ):
        monkeypatch.setenv("EMAIL_DEV_FALLBACK", "true")
        monkeypatch.setenv("MAIL_USERNAME", "user@test.com")
        monkeypatch.setenv("MAIL_PASSWORD", "secret")

        with patch(
            "logic.email_delivery._send_with_context",
            side_effect=RuntimeError("SMTP down"),
        ):
            r = form_post(client, "/auth/signup", _signup_body(unique_email, sample_geo))

        assert r.status_code == 200, r.get_json()
        assert "[DEV EMAIL FALLBACK]" in capsys.readouterr().out

    def test_signup_accepts_personal_gmail_domain(
        self, client, require_db, unique_email, sample_geo, monkeypatch
    ):
        """Citizen signup must not apply politician institutional email blocklists."""
        monkeypatch.setenv("EMAIL_DEV_FALLBACK", "true")
        monkeypatch.setenv("MAIL_USERNAME", "")
        monkeypatch.setenv("MAIL_PASSWORD", "")
        # Use a gmail-style local address still unique for the DB.
        local = unique_email.split("@")[0]
        email = f"{local}@gmail.com"
        r = form_post(client, "/auth/signup", _signup_body(email, sample_geo))
        assert r.status_code == 200, r.get_json()

    def test_resend_verification_regenerates_code(
        self, app, client, require_db, unique_email, sample_geo, monkeypatch
    ):
        monkeypatch.setenv("EMAIL_DEV_FALLBACK", "true")
        monkeypatch.setenv("MAIL_USERNAME", "")
        monkeypatch.setenv("MAIL_PASSWORD", "")
        email = unique_email
        assert form_post(client, "/auth/signup", _signup_body(email, sample_geo)).status_code == 200
        before = db_fetch_one(app, "SELECT vCode FROM users WHERE email = %(email)s", {"email": email})
        r = form_post(client, "/auth/resendVerification", {"email": email})
        assert r.status_code == 200, r.get_json()
        after = db_fetch_one(app, "SELECT vCode FROM users WHERE email = %(email)s", {"email": email})
        assert before and after
        assert after.get("vCode") is not None