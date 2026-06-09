"""Admin auth must use bcrypt only — no plaintext fallback."""
from __future__ import annotations

import pytest

from logic.adminAuth import _check_password


def test_check_password_rejects_plaintext_stored_hash():
    assert _check_password("plaintext-secret", "plaintext-secret") is False


def test_check_password_rejects_invalid_hash():
    assert _check_password("not-a-bcrypt-hash", "any-password") is False


def test_check_password_accepts_valid_bcrypt_hash():
    import bcrypt as bc

    stored = bc.hashpw(b"admin123", bc.gensalt()).decode("utf-8")
    assert _check_password(stored, "admin123") is True
    assert _check_password(stored, "wrong") is False


def test_bcrypt_import_required():
    import logic.adminAuth as admin_auth

    assert admin_auth._bcrypt is not None
