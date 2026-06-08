"""Politician/citizen role separation and self-vote protection."""
from __future__ import annotations

import uuid

import pytest

from logic.politician_service import SELF_VOTE_ERROR
from tests.conftest import db_fetch_one, form_post, json_post, signup_and_verify_user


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

    from logic.db import DB

    with app.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor()
        try:
            for ddl in (
                """
                ALTER TABLE politicianAccount
                ADD COLUMN picture NVARCHAR(500) NULL AFTER officialSourceUrl
                """,
                """
                ALTER TABLE politicianAccount
                ADD COLUMN linkedUserID INT NULL AFTER picture
                """,
            ):
                try:
                    cur.execute(ddl)
                    conn.commit()
                except Exception:
                    pass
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


def _approve_politician(
    client,
    admin_token: str,
    *,
    citizen_token: str | None = None,
) -> tuple[int, int]:
    """Signup, mark paid, approve; returns (application_id, figure_id)."""
    payload = _signup_payload(_politician_email())
    signup = json_post(
        client,
        "/politician/signup",
        payload,
        token=citizen_token,
    )
    assert signup.status_code == 200, signup.get_json()
    app_id = signup.get_json()["applicationId"]

    headers = {"Authorization": f"Bearer {admin_token}"}
    assert client.post(
        f"/admin/politician-applications/{app_id}/mark-paid",
        headers=headers,
    ).status_code == 200

    approve = client.post(
        f"/admin/politician-applications/{app_id}/approve",
        headers={**headers, "Content-Type": "application/json"},
        json={"internalNotes": "Verified for self-vote test"},
    )
    assert approve.status_code == 200, approve.get_json()
    figure_id = int(approve.get_json()["figureId"])
    return app_id, figure_id


def test_pending_politician_can_still_vote_on_public_figures(
    client, politician_tables, verified_test_user, admin_token, existing_public_figure, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    payload = _signup_payload(_politician_email())
    signup = json_post(
        client,
        "/politician/signup",
        payload,
        token=verified_test_user["token"],
    )
    assert signup.status_code == 200, signup.get_json()

    other_figure_id = existing_public_figure["figureID"]
    r = form_post(
        client,
        "/user/voteOnPublicFigure",
        {
            "figureID": str(other_figure_id),
            "userID": verified_test_user["userID"],
            "vote": "1",
            "goldenVote": "0",
        },
        token=verified_test_user["token"],
    )
    assert r.status_code == 200, r.get_json()


def test_verified_politician_cannot_vote_on_own_public_figure(
    client, politician_tables, verified_test_user, admin_token, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    _, own_figure_id = _approve_politician(
        client,
        admin_token,
        citizen_token=verified_test_user["token"],
    )

    r = form_post(
        client,
        "/user/voteOnPublicFigure",
        {
            "figureID": str(own_figure_id),
            "userID": verified_test_user["userID"],
            "vote": "1",
            "goldenVote": "0",
        },
        token=verified_test_user["token"],
    )
    assert r.status_code == 403
    assert r.get_json().get("error") == SELF_VOTE_ERROR


def test_verified_politician_can_vote_on_other_public_figures(
    client,
    politician_tables,
    verified_test_user,
    admin_token,
    existing_public_figure,
    monkeypatch,
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    _, own_figure_id = _approve_politician(
        client,
        admin_token,
        citizen_token=verified_test_user["token"],
    )
    assert own_figure_id != int(existing_public_figure["figureID"])

    r = form_post(
        client,
        "/user/voteOnPublicFigure",
        {
            "figureID": str(existing_public_figure["figureID"]),
            "userID": verified_test_user["userID"],
            "vote": "1",
            "goldenVote": "0",
        },
        token=verified_test_user["token"],
    )
    assert r.status_code == 200, r.get_json()


def test_verified_politician_can_vote_on_consultations(
    client,
    politician_tables,
    verified_test_user,
    admin_token,
    existing_question_poll,
    monkeypatch,
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    _approve_politician(
        client,
        admin_token,
        citizen_token=verified_test_user["token"],
    )

    r = form_post(
        client,
        "/user/voteOnQuestion",
        {
            "questionID": str(existing_question_poll["questionPollID"]),
            "userID": verified_test_user["userID"],
            "vote": "1",
        },
        token=verified_test_user["token"],
    )
    assert r.status_code == 200, r.get_json()


def test_politician_token_rejected_on_citizen_vote_api(
    client, politician_tables, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    payload = _signup_payload()
    json_post(client, "/politician/signup", payload)
    login = form_post(
        client,
        "/politician/login",
        {"email": payload["email"], "pass": payload["password"]},
    )
    assert login.status_code == 200
    politician_token = login.get_json()["token"]

    r = form_post(
        client,
        "/user/voteOnPublicFigure",
        {
            "figureID": "1",
            "userID": "1",
            "vote": "1",
            "goldenVote": "0",
        },
        token=politician_token,
    )
    assert r.status_code == 403


def test_get_public_figures_marks_own_profile(
    client, politician_tables, verified_test_user, admin_token, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    _, own_figure_id = _approve_politician(
        client,
        admin_token,
        citizen_token=verified_test_user["token"],
    )

    r = form_post(
        client,
        "/user/getPublicFigures",
        {"userID": verified_test_user["userID"]},
        token=verified_test_user["token"],
    )
    assert r.status_code == 200
    rows = r.get_json()
    own = [row for row in rows if int(row["figureID"]) == own_figure_id]
    assert own, "Own verified figure should appear in list"
    assert own[0].get("isOwnProfile") in (1, True)


def test_politician_signup_links_citizen_when_token_present(
    app, client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    email = _politician_email()
    payload = _signup_payload(email)
    signup = json_post(
        client,
        "/politician/signup",
        payload,
        token=verified_test_user["token"],
    )
    assert signup.status_code == 200, signup.get_json()
    app_id = signup.get_json()["applicationId"]

    row = db_fetch_one(
        app,
        "SELECT linkedUserID FROM politicianAccount WHERE politicianID = %(id)s",
        {"id": app_id},
    )
    assert row is not None
    assert int(row["linkedUserID"]) == int(verified_test_user["userID"])


def test_citizen_politician_applications_lists_only_linked_user(
    app, client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    own_email = _politician_email()
    other_email = _politician_email()

    own_signup = json_post(
        client,
        "/politician/signup",
        _signup_payload(own_email),
        token=verified_test_user["token"],
    )
    assert own_signup.status_code == 200, own_signup.get_json()

    other_signup = json_post(client, "/politician/signup", _signup_payload(other_email))
    assert other_signup.status_code == 200, other_signup.get_json()

    r = client.get(
        "/user/politician-applications",
        headers={"Authorization": f"Bearer {verified_test_user['token']}"},
    )
    assert r.status_code == 200, r.get_json()
    rows = r.get_json()
    emails = {row["email"] for row in rows}
    assert own_email in emails
    assert other_email not in emails


def _approve_politician_for_citizen(
    client,
    admin_token: str,
    citizen_user: dict,
    *,
    email: str | None = None,
) -> tuple[int, int]:
    payload = _signup_payload(email or citizen_user["email"])
    signup = json_post(
        client,
        "/politician/signup",
        payload,
        token=citizen_user["token"],
    )
    assert signup.status_code == 200, signup.get_json()
    app_id = signup.get_json()["applicationId"]

    headers = {"Authorization": f"Bearer {admin_token}"}
    assert client.post(
        f"/admin/politician-applications/{app_id}/mark-paid",
        headers=headers,
    ).status_code == 200

    approve = client.post(
        f"/admin/politician-applications/{app_id}/approve",
        headers={**headers, "Content-Type": "application/json"},
        json={"internalNotes": "Verified"},
    )
    assert approve.status_code == 200, approve.get_json()
    return app_id, int(approve.get_json()["figureId"])


def test_ali_registered_azeem_can_vote_for_ali(
    app,
    client,
    politician_tables,
    verified_test_user,
    admin_token,
    sample_geo,
    monkeypatch,
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    ali = signup_and_verify_user(
        app,
        client,
        email=f"ali_{uuid.uuid4().hex[:8]}@institution.example.com",
        password="TestPass123!",
        sample_geo=sample_geo,
        u_name="Ali",
    )
    _, ali_figure_id = _approve_politician_for_citizen(
        client, admin_token, ali, email=ali["email"]
    )

    r = form_post(
        client,
        "/user/voteOnPublicFigure",
        {
            "figureID": str(ali_figure_id),
            "userID": verified_test_user["userID"],
            "vote": "1",
            "goldenVote": "0",
        },
        token=verified_test_user["token"],
    )
    assert r.status_code == 200, r.get_json()

    rows = form_post(
        client,
        "/user/getPublicFigures",
        {"userID": verified_test_user["userID"]},
        token=verified_test_user["token"],
    ).get_json()
    ali_row = [row for row in rows if int(row["figureID"]) == ali_figure_id]
    assert ali_row
    assert ali_row[0].get("isOwnProfile") not in (1, True)


def test_ali_cannot_vote_for_own_public_figure(
    app,
    client,
    politician_tables,
    admin_token,
    sample_geo,
    monkeypatch,
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    ali = signup_and_verify_user(
        app,
        client,
        email=f"ali_{uuid.uuid4().hex[:8]}@institution.example.com",
        password="TestPass123!",
        sample_geo=sample_geo,
        u_name="Ali",
    )
    _, ali_figure_id = _approve_politician_for_citizen(
        client, admin_token, ali, email=ali["email"]
    )

    r = form_post(
        client,
        "/user/voteOnPublicFigure",
        {
            "figureID": str(ali_figure_id),
            "userID": ali["userID"],
            "vote": "1",
            "goldenVote": "0",
        },
        token=ali["token"],
    )
    assert r.status_code == 403
    assert r.get_json().get("error") == SELF_VOTE_ERROR


def test_citizen_can_register_politician_with_same_email(
    app, client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    payload = _signup_payload(verified_test_user["email"])
    signup = json_post(
        client,
        "/politician/signup",
        payload,
        token=verified_test_user["token"],
    )
    assert signup.status_code == 200, signup.get_json()

    row = db_fetch_one(
        app,
        """
        SELECT linkedUserID FROM politicianAccount
        WHERE politicianID = %(id)s
        """,
        {"id": signup.get_json()["applicationId"]},
    )
    assert int(row["linkedUserID"]) == int(verified_test_user["userID"])


def test_citizen_cannot_register_politician_with_other_citizen_email(
    app, client, politician_tables, verified_test_user, sample_geo, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    other = signup_and_verify_user(
        app,
        client,
        email=f"other_{uuid.uuid4().hex[:8]}@institution.example.com",
        password="TestPass123!",
        sample_geo=sample_geo,
    )
    payload = _signup_payload(other["email"])
    signup = json_post(
        client,
        "/politician/signup",
        payload,
        token=verified_test_user["token"],
    )
    assert signup.status_code == 409
    assert signup.get_json().get("error") == "email already registered"


def test_duplicate_politician_email_blocked(
    client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    email = _politician_email()
    payload = _signup_payload(email)
    assert json_post(
        client, "/politician/signup", payload, token=verified_test_user["token"]
    ).status_code == 200
    dup = json_post(
        client, "/politician/signup", payload, token=verified_test_user["token"]
    )
    assert dup.status_code == 409


def test_web_signup_blocks_existing_citizen_email_without_token(
    client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    payload = _signup_payload(verified_test_user["email"])
    signup = json_post(client, "/politician/signup", payload)
    assert signup.status_code == 409
    assert signup.get_json().get("error") == "email already registered"


def test_citizen_politician_applications_ignores_unlinked_other_user(
    app, client, politician_tables, verified_test_user, monkeypatch
):
    """Unlinked applications belong to other citizens and must not leak."""
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    stranger_email = _politician_email()

    stranger_signup = json_post(
        client,
        "/politician/signup",
        _signup_payload(stranger_email),
    )
    assert stranger_signup.status_code == 200, stranger_signup.get_json()

    r = client.get(
        "/user/politician-applications",
        headers={"Authorization": f"Bearer {verified_test_user['token']}"},
    )
    assert r.status_code == 200, r.get_json()
    emails = {row["email"] for row in r.get_json()}
    assert stranger_email not in emails
