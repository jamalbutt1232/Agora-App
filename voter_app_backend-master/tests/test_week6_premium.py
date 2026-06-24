"""Week 6 — politician Premium analytics access control."""
from __future__ import annotations

import uuid
from datetime import datetime, timedelta

import pytest

from tests.conftest import db_fetch_one, form_post, json_post
from tests.test_politician_milestone4 import _signup_payload, politician_tables, admin_token


def _auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _signup_and_approve(client, admin_tok: str):
    payload = _signup_payload()
    r = json_post(client, "/politician/signup", payload)
    assert r.status_code in (200, 201), r.get_data(as_text=True)
    app_id = r.get_json().get("applicationId") or r.get_json().get("politicianID")
    assert app_id

    login = form_post(
        client,
        "/politician/login",
        {"email": payload["email"], "pass": payload["password"]},
    )
    assert login.status_code == 200
    pol_token = login.get_json()["token"]

    mark = json_post(
        client,
        f"/admin/politician-applications/{app_id}/mark-paid",
        {},
        token=admin_tok,
    )
    assert mark.status_code == 200, mark.get_data(as_text=True)

    approve = json_post(
        client,
        f"/admin/politician-applications/{app_id}/approve",
        {"internalNotes": "week6 test"},
        token=admin_tok,
    )
    assert approve.status_code == 200, approve.get_data(as_text=True)
    return pol_token, int(app_id), payload["email"]


def _set_premium_active(app, politician_id: int) -> None:
    from logic.db import DB

    expires = datetime.utcnow() + timedelta(days=30)
    with app.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor()
        try:
            cur.execute(
                """
                UPDATE politicianAccount SET
                    premiumStatus = 'active',
                    premiumExpiresAt = %(exp)s,
                    stripePremiumSubscriptionID = 'sub_test_week6'
                WHERE politicianID = %(pid)s
                """,
                {"exp": expires, "pid": politician_id},
            )
            conn.commit()
        finally:
            conn.close()


@pytest.fixture
def week6_schema(require_db, app, politician_tables):
    from logic.db import DB

    row = db_fetch_one(
        app,
        """
        SELECT COUNT(*) AS c FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'politicianAccount'
          AND COLUMN_NAME = 'premiumStatus'
        """,
    )
    if not row or int(row["c"]) == 0:
        pytest.skip("Run sql/migrations/014_week6_politician_premium.sql first")
    return True


def test_analytics_summary_locked_without_premium(client, admin_token, week6_schema):
    pol_token, pol_id, _ = _signup_and_approve(client, admin_token)
    r = client.get(
        "/politician/analytics/summary",
        headers=_auth_header(pol_token),
    )
    assert r.status_code == 200
    body = r.get_json()
    assert body.get("locked") is True
    assert body.get("premiumActive") is False


def test_analytics_demographics_denied_without_premium(client, admin_token, week6_schema):
    pol_token, _, _ = _signup_and_approve(client, admin_token)
    r = client.get(
        "/politician/analytics/demographics",
        headers=_auth_header(pol_token),
    )
    assert r.status_code == 403
    assert "Premium" in (r.get_json().get("error") or "")


def test_analytics_demographics_allowed_with_premium(client, admin_token, week6_schema, app):
    pol_token, pol_id, _ = _signup_and_approve(client, admin_token)
    _set_premium_active(app, pol_id)
    r = client.get(
        "/politician/analytics/demographics",
        headers=_auth_header(pol_token),
    )
    assert r.status_code == 200
    body = r.get_json()
    assert "age" in body
    assert "gender" in body
    assert "userID" not in str(body)


def test_citizen_cannot_access_premium_analytics(client, unique_email, week6_schema):
    signup = form_post(
        client,
        "/auth/signup",
        {
            "Uname": "Citizen Test",
            "email": unique_email,
            "pass": "TestPass123!",
            "gender": "m",
            "cityID": "1",
            "age": "25",
            "privacyAccepted": "1",
            "dataProcessingConsent": "1",
            "termsAccepted": "1",
        },
    )
    if signup.status_code not in (200, 201):
        pytest.skip("citizen signup unavailable in test DB")
    token = signup.get_json().get("token")
    if not token:
        pytest.skip("no citizen token from signup")

    r = client.get(
        "/politician/analytics/demographics",
        headers=_auth_header(token),
    )
    assert r.status_code == 403


def test_analytics_insights_votes_source(client, admin_token, week6_schema, app):
    pol_token, pol_id, _ = _signup_and_approve(client, admin_token)
    _set_premium_active(app, pol_id)
    r = client.get(
        "/politician/analytics/insights?source=votes&period=weekly&territoryLevel=province",
        headers=_auth_header(pol_token),
    )
    assert r.status_code == 200, r.get_json()
    body = r.get_json()
    assert body.get("source") == "votes"
    assert "summary" in body
    assert "age" in body
    assert "trends" in body
    assert "userID" not in str(body)
    assert "passwordHash" not in str(body)


def test_analytics_catalog_lists_ballot_sources(client, admin_token, week6_schema, app):
    pol_token, pol_id, _ = _signup_and_approve(client, admin_token)
    _set_premium_active(app, pol_id)
    r = client.get(
        "/politician/analytics/catalog",
        headers=_auth_header(pol_token),
    )
    assert r.status_code == 200, r.get_json()
    body = r.get_json()
    assert "votes" in body
    assert "consultations" in body
    assert "polls" in body
    assert "privacyNote" in body


def test_analytics_insights_invalid_source(client, admin_token, week6_schema, app):
    pol_token, pol_id, _ = _signup_and_approve(client, admin_token)
    _set_premium_active(app, pol_id)
    r = client.get(
        "/politician/analytics/insights?source=invalid",
        headers=_auth_header(pol_token),
    )
    assert r.status_code == 400


def test_export_csv_requires_premium(client, admin_token, week6_schema, app):
    pol_token, pol_id, _ = _signup_and_approve(client, admin_token)
    denied = client.get(
        "/politician/analytics/export?format=csv",
        headers=_auth_header(pol_token),
    )
    assert denied.status_code == 403

    _set_premium_active(app, pol_id)
    ok = client.get(
        "/politician/analytics/export?format=csv",
        headers=_auth_header(pol_token),
    )
    assert ok.status_code == 200
    assert "text/csv" in (ok.content_type or "")
    assert "passwordHash" not in ok.get_data(as_text=True)
