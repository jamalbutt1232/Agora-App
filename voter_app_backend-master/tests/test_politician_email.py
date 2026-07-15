"""Politician email validation — format only; personal providers allowed."""
from __future__ import annotations

import pytest

from logic.politician_email import (
    is_institutional_email_signal,
    is_known_personal_email_domain,
    validate_politician_email,
)


@pytest.mark.parametrize(
    "email",
    [
        "politician.name@gmail.com",
        "candidate@outlook.com",
        "official@yahoo.com",
        "representative@icloud.com",
        "person@customdomain.it",
        "mayor@comune.roma.it",
        "clerk@agency.gov.it",
    ],
)
def test_validate_accepts_personal_and_institutional_emails(email: str):
    ok, err = validate_politician_email(email)
    assert ok is True
    assert err is None


@pytest.mark.parametrize(
    "email",
    [
        "",
        "not-an-email",
        "@gmail.com",
        "user@",
        "user space@gmail.com",
    ],
)
def test_validate_rejects_invalid_format(email: str):
    ok, err = validate_politician_email(email)
    assert ok is False
    assert err == "invalid email"


def test_validate_normalizes_case_and_whitespace():
    ok, err = validate_politician_email("  Candidate.Name@Gmail.COM ")
    assert ok is True
    assert err is None


def test_personal_domain_is_soft_signal_only():
    assert is_known_personal_email_domain("user@gmail.com") is True
    assert is_known_personal_email_domain("mayor@comune.roma.it") is False
    # Soft signal must not affect acceptance:
    ok, _ = validate_politician_email("user@gmail.com")
    assert ok is True


def test_institutional_signal_helpers():
    assert is_institutional_email_signal("mayor@comune.roma.it") is True
    assert is_institutional_email_signal("clerk@agency.gov.it") is True
    assert is_institutional_email_signal("user@gmail.com") is False
    assert is_institutional_email_signal("user@notmycomunity.it") is False
