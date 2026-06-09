"""Milestone 4 — politician registration, verification, publicFigure checkmark."""
from __future__ import annotations

import uuid

import pytest

from tests.conftest import db_fetch_one, form_post, json_post


def _politician_email() -> str:
    return f"politician_{uuid.uuid4().hex[:10]}@institution.example.com"


def _signup_payload(email: str | None = None) -> dict:
    return {
        "fullName": "Test Politician",
        "email": email or _politician_email(),
        "password": "TestPass123!",
        "role": "Mayor",
        "organization": "Comune di Test",
        "territoryType": "municipality",
        "territoryLabel": "Roma",
        "officialSourceUrl": "https://example.gov.it/profile",
    }


@pytest.fixture
def politician_tables(require_db, app):
    row = db_fetch_one(
        app,
        """
        SELECT COUNT(*) AS c FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'politicianAccount'
        """,
    )
    if not row or int(row["c"]) == 0:
        pytest.skip("Run sql/migrations/005_politician_milestone4.sql first")

    pic_col = db_fetch_one(
        app,
        """
        SELECT COUNT(*) AS c FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'politicianAccount'
          AND COLUMN_NAME = 'picture'
        """,
    )
    if not pic_col or int(pic_col["c"]) == 0:
        from logic.db import DB

        with app.app_context():
            conn = DB.connection.get_connection()
            cur = conn.cursor()
            try:
                cur.execute(
                    """
                    ALTER TABLE politicianAccount
                    ADD COLUMN picture NVARCHAR(500) NULL AFTER officialSourceUrl
                    """
                )
                conn.commit()
            finally:
                conn.close()

    return True


@pytest.fixture
def admin_token(client, require_db, politician_tables, app):
    from logic.db import DB

    def _login():
        return form_post(client, "/admin/login", {"email": "admin@test.com", "pass": "admin123"})

    r = _login()
    if r.status_code != 200:
        import bcrypt as bc

        pwd_hash = bc.hashpw(b"admin123", bc.gensalt()).decode("utf-8")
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
        r = _login()
    if r.status_code != 200:
        pytest.skip("Admin login failed — could not seed admin@test.com")
    return r.get_json()["token"]


def test_politician_signup(client, politician_tables, monkeypatch):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    payload = _signup_payload()
    r = json_post(client, "/politician/signup", payload)
    assert r.status_code == 200, r.get_json()
    body = r.get_json()
    assert body.get("applicationId")


def test_politician_signup_duplicate_email_blocked(client, politician_tables, monkeypatch):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    email = _politician_email()
    payload = _signup_payload(email)
    assert json_post(client, "/politician/signup", payload).status_code == 200
    r = json_post(client, "/politician/signup", payload)
    assert r.status_code == 409


def test_politician_login_rejects_unknown_and_wrong_password_same_error(
    client, politician_tables, monkeypatch,
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    payload = _signup_payload()
    json_post(client, "/politician/signup", payload)

    unknown = form_post(
        client,
        "/politician/login",
        {"email": "nobody@test.com", "pass": payload["password"]},
    )
    wrong = form_post(
        client,
        "/politician/login",
        {"email": payload["email"], "pass": "wrong-password-123"},
    )

    assert unknown.status_code == 401
    assert wrong.status_code == 401
    assert unknown.get_json() == {"error": "invalid credentials"}
    assert wrong.get_json() == {"error": "invalid credentials"}


def test_politician_login_and_status(client, politician_tables, monkeypatch):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    payload = _signup_payload()
    json_post(client, "/politician/signup", payload)
    r = form_post(
        client,
        "/politician/login",
        {"email": payload["email"], "pass": payload["password"]},
    )
    assert r.status_code == 200, r.get_json()
    token = r.get_json()["token"]
    assert r.get_json()["status"] == "payment_pending"

    headers = {"Authorization": f"Bearer {token}"}
    me = client.get("/politician/me", headers=headers)
    assert me.status_code == 200
    assert me.get_json()["email"] == payload["email"]

    status = client.get("/politician/status", headers=headers)
    assert status.status_code == 200
    assert status.get_json()["status"] == "payment_pending"


def test_admin_verification_flow_creates_verified_figure(
    app, client, admin_token, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    monkeypatch.setenv("PUBLIC_API_BASE_URL", "http://153.92.210.215")
    monkeypatch.setenv("R2_PROFILE_URLS_VIA_API", "1")
    payload = _signup_payload()
    payload["pictureUrl"] = "http://153.92.210.215/media/object/politicians/test-photo.jpg"
    signup = json_post(client, "/politician/signup", payload).get_json()
    app_id = signup["applicationId"]

    headers = {"Authorization": f"Bearer {admin_token}"}
    mark = client.post(
        f"/admin/politician-applications/{app_id}/mark-paid",
        headers=headers,
    )
    assert mark.status_code == 200, mark.get_json()
    assert mark.get_json()["status"] == "pending_verification"
    assert mark.get_json().get("slaDueAt")

    approve = client.post(
        f"/admin/politician-applications/{app_id}/approve",
        headers={**headers, "Content-Type": "application/json"},
        json={"internalNotes": "Verified via official registry"},
    )
    assert approve.status_code == 200, approve.get_json()
    approved = approve.get_json()
    assert approved["status"] == "verified"
    figure_id = approved.get("figureId")
    assert figure_id

    fig = db_fetch_one(
        app,
        "SELECT isVerified, politicianID, PFname, picture FROM publicFigure WHERE figureID = %(id)s",
        {"id": figure_id},
    )
    assert fig is not None
    assert int(fig["isVerified"]) == 1
    assert int(fig["politicianID"]) == app_id
    assert fig.get("picture")
    assert "politicians/test-photo.jpg" in str(fig.get("picture"))

    citizen_headers = {
        "Authorization": f"Bearer {verified_test_user['token']}",
        "Content-Type": "application/x-www-form-urlencoded",
    }
    pf_list = client.post(
        "/user/getPublicFigures",
        data=f"userID={verified_test_user['userID']}",
        headers=citizen_headers,
    )
    assert pf_list.status_code == 200
    rows = pf_list.get_json()
    match = [r for r in rows if int(r["figureID"]) == int(figure_id)]
    assert match, "Verified politician should appear in citizen figure list"
    assert match[0].get("isVerified") in (1, True)
    assert match[0].get("picture")
    assert "politicians/test-photo.jpg" in str(match[0].get("picture"))


def test_admin_reject_and_request_changes(
    client, admin_token, politician_tables, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    payload = _signup_payload()
    app_id = json_post(client, "/politician/signup", payload).get_json()["applicationId"]
    headers = {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}

    reject = client.post(
        f"/admin/politician-applications/{app_id}/reject",
        headers=headers,
        json={"internalNotes": "Insufficient documentation"},
    )
    assert reject.status_code == 200
    assert reject.get_json()["status"] == "rejected"

    payload2 = _signup_payload()
    app_id2 = json_post(client, "/politician/signup", payload2).get_json()["applicationId"]
    client.post(f"/admin/politician-applications/{app_id2}/mark-paid", headers=headers)

    changes = client.post(
        f"/admin/politician-applications/{app_id2}/request-changes",
        headers=headers,
        json={"internalNotes": "Update official source URL"},
    )
    assert changes.status_code == 200
    assert changes.get_json()["status"] == "changes_requested"
