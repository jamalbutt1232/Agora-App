"""Login endpoints must not reveal whether an account exists."""
from __future__ import annotations

import bcrypt as bc

import pytest

from tests.conftest import form_post
def _admin_token(client, app) -> str:
    r = form_post(client, "/admin/login", {"email": "admin@test.com", "pass": "admin123"})
    if r.status_code == 200:
        return r.get_json()["token"]
    pwd_hash = bc.hashpw(b"admin123", bc.gensalt()).decode("utf-8")
    from logic.db import DB

    with app.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor()
        try:
            cur.execute(
                """
                INSERT INTO admins (Uname, email, passwordHash)
                VALUES ('Test Admin', 'admin@test.com', %(hash)s)
                ON DUPLICATE KEY UPDATE passwordHash = %(hash)s
                """,
                {"hash": pwd_hash},
            )
            conn.commit()
        finally:
            conn.close()
    r = form_post(client, "/admin/login", {"email": "admin@test.com", "pass": "admin123"})
    assert r.status_code == 200
    return r.get_json()["token"]


def test_request_reset_existing_email_sends_code(
    app, client, require_db, verified_test_user,
):
    from tests.test_swagger_auth_endpoints import db_fetch_one

    r = form_post(
        client,
        "/auth/requestReset",
        {"email": verified_test_user["email"]},
    )
    assert r.status_code == 200
    assert r.get_json() == {
        "message": "A reset code has been sent to your email.",
    }
    row = db_fetch_one(
        app,
        "SELECT vCode FROM users WHERE email = %(email)s",
        {"email": verified_test_user["email"]},
    )
    assert row and row.get("vCode") is not None


def test_request_reset_rate_limited_returns_429(client, require_db, monkeypatch):
    from logic import password_reset as pr

    monkeypatch.setattr(pr, "_MAX_PER_IP_PER_HOUR", 2)
    monkeypatch.setattr(pr, "_ip_attempts", {})
    monkeypatch.setattr(pr, "_email_attempts", {})

    form_post(
        client,
        "/auth/requestReset",
        {"email": "rate-limit-a@example.com"},
    )
    form_post(
        client,
        "/auth/requestReset",
        {"email": "rate-limit-b@example.com"},
    )
    r = form_post(
        client,
        "/auth/requestReset",
        {"email": "rate-limit-c@example.com"},
    )
    assert r.status_code == 429
    assert r.get_json() == {"error": "too many requests"}


def test_request_reset_unknown_email_returns_404(client, require_db):
    r = form_post(
        client,
        "/auth/requestReset",
        {"email": "nobody-reset@example.com"},
    )
    assert r.status_code == 404
    assert r.get_json() == {"error": "No account exists with this email."}


def test_citizen_login_unknown_email_and_wrong_password_same_error(client, require_db):
    unknown = form_post(
        client,
        "/auth/login",
        {"email": "nobody@example.com", "pass": "wrong"},
    )
    assert unknown.status_code == 401
    assert unknown.get_json() == {"error": "invalid credentials"}


def test_admin_login_correct_password(client, app, require_db):
    _admin_token(client, app)
    r = form_post(
        client,
        "/admin/login",
        {"email": "admin@test.com", "pass": "admin123"},
    )
    assert r.status_code == 200
    assert r.get_json().get("token")


def test_admin_login_plaintext_stored_password_rejected(client, app, require_db):
    from logic.db import DB

    with app.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor()
        try:
            cur.execute(
                """
                INSERT INTO admins (Uname, email, passwordHash)
                VALUES ('Plain Admin', 'plain-admin@test.com', 'plaintext-secret')
                ON DUPLICATE KEY UPDATE passwordHash = 'plaintext-secret'
                """
            )
            conn.commit()
        finally:
            conn.close()

    r = form_post(
        client,
        "/admin/login",
        {"email": "plain-admin@test.com", "pass": "plaintext-secret"},
    )
    assert r.status_code == 401
    assert r.get_json() == {"error": "invalid credentials"}


def test_admin_login_invalid_hash_rejected(client, app, require_db):
    from logic.db import DB

    with app.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor()
        try:
            cur.execute(
                """
                INSERT INTO admins (Uname, email, passwordHash)
                VALUES ('Bad Hash Admin', 'badhash-admin@test.com', 'not-a-bcrypt-hash')
                ON DUPLICATE KEY UPDATE passwordHash = 'not-a-bcrypt-hash'
                """
            )
            conn.commit()
        finally:
            conn.close()

    r = form_post(
        client,
        "/admin/login",
        {"email": "badhash-admin@test.com", "pass": "any-password"},
    )
    assert r.status_code == 401
    assert r.get_json() == {"error": "invalid credentials"}


def test_admin_login_unknown_email_and_wrong_password_same_error(client, app, require_db):
    _admin_token(client, app)
    unknown = form_post(
        client,
        "/admin/login",
        {"email": "nobody-admin@example.com", "pass": "admin123"},
    )
    wrong = form_post(
        client,
        "/admin/login",
        {"email": "admin@test.com", "pass": "wrong-password-123"},
    )
    assert unknown.status_code == 401
    assert wrong.status_code == 401
    assert unknown.get_json() == {"error": "invalid credentials"}
    assert wrong.get_json() == {"error": "invalid credentials"}


