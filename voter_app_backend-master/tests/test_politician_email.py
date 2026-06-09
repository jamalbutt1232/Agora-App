"""Politician institutional email validation."""
from __future__ import annotations

import pytest

from logic.politician_email import validate_politician_email


@pytest.mark.parametrize(
    ("email", "expected_ok"),
    [
        ("mayor@comune.roma.it", True),
        ("info@milano.comune.it", True),
        ("user@notmycomunity.it", False),
        ("user@fakecomune.it", False),
        ("clerk@agency.gov.it", True),
        ("student@uni.edu.it", True),
    ],
)
def test_institutional_email_rules(monkeypatch, email: str, expected_ok: bool):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    monkeypatch.setenv("POLITICIAN_ALLOWED_EMAIL_DOMAINS", "")
    monkeypatch.setenv("POLITICIAN_REQUIRE_INSTITUTIONAL_EMAIL", "true")
    ok, _ = validate_politician_email(email)
    assert ok is expected_ok
