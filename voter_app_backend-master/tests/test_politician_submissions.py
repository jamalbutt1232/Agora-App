"""Politician-only consultation/poll submission authorization."""
from __future__ import annotations

import pytest

from logic.politician_service import SUBMISSION_DENIED_ERROR
from tests.conftest import db_fetch_one, form_post, json_post
from tests.test_politician_self_vote import _politician_email, _signup_payload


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
    return True


@pytest.fixture
def admin_token(client, require_db, politician_tables, app):
    from logic.db import DB
    import bcrypt as bc

    def _login():
        return form_post(client, "/admin/login", {"email": "admin@test.com", "pass": "admin123"})

    r = _login()
    if r.status_code != 200:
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


def _consultation_payload(city_id: str) -> dict:
    return {
        "cityID": city_id,
        "qText": "Politician consultation request",
        "endDate": "2030-12-31",
        "srbv": "1",
        "details": "Submitted by verified politician",
        "resultsPublic": "1",
    }


def _approve_verified_politician(client, admin_token, *, citizen_token: str) -> dict:
    """Signup with national territory, mark paid, approve; returns signup payload."""
    payload = _signup_payload(_politician_email())
    payload["territoryType"] = "national"
    payload["territoryLabel"] = "Italia"
    signup = json_post(client, "/politician/signup", payload, token=citizen_token)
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
        json={"internalNotes": "Verified for submission test"},
    )
    assert approve.status_code == 200, approve.get_json()
    return payload


def _poll_payload() -> dict:
    return {
        "sText": "Politician poll subtitle",
        "questionText": "Should we extend park hours?",
        "endDate": "2030-12-31",
        "srbv": "1",
        "details": "Poll details",
        "resultsPublic": "1",
        "responseType": "BINARY_NULLABLE",
    }


class TestPoliticianSubmissionAuth:
    def test_citizen_cannot_submit_consultation(
        self, client, politician_tables, verified_test_user, sample_geo
    ):
        r = form_post(
            client,
            "/politician/consultation-requests",
            _consultation_payload(sample_geo["cityID"]),
            token=verified_test_user["token"],
        )
        assert r.status_code == 403
        assert r.get_json().get("error") == SUBMISSION_DENIED_ERROR

    def test_citizen_blocked_user_submit_consultation_route(
        self, client, politician_tables, verified_test_user, sample_geo
    ):
        r = form_post(
            client,
            "/user/submitConsultation",
            _consultation_payload(sample_geo["cityID"]),
            token=verified_test_user["token"],
        )
        assert r.status_code == 403
        assert r.get_json().get("error") == SUBMISSION_DENIED_ERROR

    def test_unauthenticated_cannot_submit_consultation(
        self, client, politician_tables, sample_geo
    ):
        r = form_post(
            client,
            "/politician/consultation-requests",
            _consultation_payload(sample_geo["cityID"]),
        )
        assert r.status_code == 401

    def test_pending_politician_cannot_submit(
        self, client, politician_tables, verified_test_user, sample_geo, monkeypatch
    ):
        monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
        payload = _signup_payload(_politician_email())
        signup = json_post(
            client,
            "/politician/signup",
            payload,
            token=verified_test_user["token"],
        )
        assert signup.status_code == 200

        r = form_post(
            client,
            "/politician/consultation-requests",
            _consultation_payload(sample_geo["cityID"]),
            token=verified_test_user["token"],
        )
        assert r.status_code == 403
        assert r.get_json().get("error") == SUBMISSION_DENIED_ERROR

    def test_verified_politician_can_submit_consultation(
        self,
        app,
        client,
        politician_tables,
        verified_test_user,
        admin_token,
        sample_geo,
        monkeypatch,
    ):
        monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
        _approve_verified_politician(
            client,
            admin_token,
            citizen_token=verified_test_user["token"],
        )

        r = form_post(
            client,
            "/politician/consultation-requests",
            _consultation_payload(sample_geo["cityID"]),
            token=verified_test_user["token"],
        )
        assert r.status_code == 200, r.get_json()
        body = r.get_json()
        assert body["status"] == "pending_review"
        cid = body["consultationId"]
        assert cid

        row = db_fetch_one(
            app,
            """
            SELECT editorialStatus, isActive, submittedByPoliticianID
            FROM ballot WHERE ballotID = %(id)s
            """,
            {"id": cid},
        )
        assert row is not None
        assert row.get("editorialStatus") == "pending_review"
        assert int(row.get("isActive") or 0) == 0
        assert row.get("submittedByPoliticianID") is not None

    def test_verified_politician_can_submit_poll_with_politician_token(
        self,
        app,
        client,
        politician_tables,
        verified_test_user,
        admin_token,
        monkeypatch,
    ):
        monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
        payload = _approve_verified_politician(
            client,
            admin_token,
            citizen_token=verified_test_user["token"],
        )

        login = form_post(
            client,
            "/politician/login",
            {"email": payload["email"], "pass": payload["password"]},
        )
        assert login.status_code == 200
        pol_token = login.get_json()["token"]

        r = form_post(
            client,
            "/politician/poll-requests",
            _poll_payload(),
            token=pol_token,
        )
        assert r.status_code == 200, r.get_json()
        poll_id = r.get_json()["pollId"]
        row = db_fetch_one(
            app,
            """
            SELECT ballotKind, editorialStatus, isActive, submittedByPoliticianID
            FROM ballot WHERE ballotID = %(id)s
            """,
            {"id": poll_id},
        )
        assert row["ballotKind"] == "SURVEY"
        assert row.get("editorialStatus") == "pending_review"
        assert int(row.get("isActive") or 0) == 0

    def test_pending_poll_not_in_public_survey_list(
        self,
        client,
        politician_tables,
        verified_test_user,
        admin_token,
        monkeypatch,
    ):
        monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
        _approve_verified_politician(
            client,
            admin_token,
            citizen_token=verified_test_user["token"],
        )
        submit = form_post(
            client,
            "/politician/poll-requests",
            _poll_payload(),
            token=verified_test_user["token"],
        )
        assert submit.status_code == 200, submit.get_json()
        poll_id = submit.get_json()["pollId"]

        listed = form_post(
            client,
            "/user/getSurveys",
            {"userID": verified_test_user["userID"]},
            token=verified_test_user["token"],
        )
        assert listed.status_code == 200, listed.get_json()
        ids = {int(row.get("surveyID")) for row in listed.get_json()}
        assert int(poll_id) not in ids

    def test_citizen_can_still_vote_on_approved_consultation(
        self,
        client,
        politician_tables,
        verified_test_user,
        existing_question_poll,
    ):
        r = form_post(
            client,
            "/user/voteOnQuestion",
            {
                "questionID": existing_question_poll["questionPollID"],
                "userID": verified_test_user["userID"],
                "vote": "1",
            },
            token=verified_test_user["token"],
        )
        assert r.status_code == 200, r.get_json()
