"""Politician Stripe Checkout — secure payment flow (Milestone 4)."""
from __future__ import annotations

from unittest.mock import MagicMock, patch

import pytest

from logic.politician_stripe import (
    complete_politician_checkout_session,
    create_politician_checkout_session,
    mark_politician_paid,
    politician_checkout_completed,
    stripe_configured,
)
from tests.conftest import form_post, json_post
from tests.test_politician_milestone4 import _signup_payload, politician_tables


def test_stripe_configured_requires_valid_key(monkeypatch):
    monkeypatch.setenv("STRIPE_SECRET_KEY", "")
    assert stripe_configured() is False
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_abc")
    assert stripe_configured() is True


def test_checkout_returns_503_when_stripe_not_configured(
    client, politician_tables, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    monkeypatch.setenv("STRIPE_SECRET_KEY", "")
    payload = _signup_payload()
    json_post(client, "/politician/signup", payload)
    login = form_post(
        client,
        "/politician/login",
        {"email": payload["email"], "pass": payload["password"]},
    )
    token = login.get_json()["token"]
    r = client.post(
        "/politician/payment/checkout",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert r.status_code == 503


def test_checkout_rejects_already_paid(client, politician_tables, monkeypatch):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_fake")
    payload = _signup_payload()
    signup = json_post(client, "/politician/signup", payload).get_json()
    pid = signup["applicationId"]

    from logic.db import DB

    with client.application.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor()
        cur.execute(
            """
            UPDATE politicianAccount
            SET paymentStatus = 'paid', accountStatus = 'pending_verification'
            WHERE politicianID = %(id)s
            """,
            {"id": pid},
        )
        conn.commit()
        conn.close()

    login = form_post(
        client,
        "/politician/login",
        {"email": payload["email"], "pass": payload["password"]},
    )
    token = login.get_json()["token"]
    with patch("logic.politician_stripe.stripe_configured", return_value=True):
        r = client.post(
            "/politician/payment/checkout",
            headers={"Authorization": f"Bearer {token}"},
        )
    assert r.status_code == 400
    assert "already" in r.get_json().get("error", "").lower()


def test_mark_politician_paid_idempotent(app, politician_tables, monkeypatch):
    import uuid

    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    email = f"idem_stripe_{uuid.uuid4().hex[:8]}@test.com"
    with app.app_context():
        from logic.db import DB

        conn = DB.connection.get_connection()
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO politicianAccount (
                fullName, email, passwordHash, role, organization,
                territoryType, territoryLabel, accountStatus, paymentStatus
            ) VALUES (
                'Idem Test', %(email)s, 'x', 'Mayor', 'Org',
                'national', 'Italy', 'payment_pending', 'unpaid'
            )
            """,
            {"email": email},
        )
        conn.commit()
        pid = cur.lastrowid
        conn.close()

        first = mark_politician_paid(pid, session_id="cs_test_1")
        assert first["ok"] is True
        assert first.get("alreadyPaid") is False

        second = mark_politician_paid(pid, session_id="cs_test_2")
        assert second["ok"] is True
        assert second.get("alreadyPaid") is True


def test_complete_rejects_wrong_politician_metadata(monkeypatch):
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_fake")
    session = {
        "id": "cs_test_abc",
        "payment_status": "paid",
        "payment_intent": "pi_1",
        "customer": "cus_1",
        "metadata": {
            "payment_type": "politician_registration",
            "politicianID": "999",
        },
    }
    with patch("logic.politician_stripe.stripe_configured", return_value=True):
        with patch(
            "logic.politician_stripe.stripe.checkout.Session.retrieve",
            return_value=session,
        ):
            result = complete_politician_checkout_session(1, "cs_test_abc")
    assert result["ok"] is False
    assert "belong" in result.get("error", "").lower()


def test_politician_checkout_completed_marks_paid(monkeypatch):
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_fake")
    session = {
        "id": "cs_webhook_1",
        "payment_status": "paid",
        "payment_intent": "pi_wh",
        "customer": "cus_wh",
        "metadata": {
            "payment_type": "politician_registration",
            "politicianID": "1",
        },
    }
    with patch("logic.politician_stripe.stripe_configured", return_value=True):
        with patch(
            "logic.politician_stripe.stripe.checkout.Session.retrieve",
            return_value=session,
        ):
            with patch(
                "logic.politician_stripe.mark_politician_paid",
                return_value={"ok": True, "status": "pending_verification"},
            ) as mark:
                result = politician_checkout_completed("cs_webhook_1")
    assert result["ok"] is True
    mark.assert_called_once()


def _admin_token(client, app) -> str:
    r = form_post(client, "/admin/login", {"email": "admin@test.com", "pass": "admin123"})
    if r.status_code == 200:
        return r.get_json()["token"]
    import bcrypt as bc

    from logic.db import DB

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
    r = form_post(client, "/admin/login", {"email": "admin@test.com", "pass": "admin123"})
    assert r.status_code == 200
    return r.get_json()["token"]


def test_admin_mark_paid_blocked_when_disabled(
    client, politician_tables, monkeypatch, app
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    monkeypatch.setenv("ALLOW_ADMIN_MARK_PAID", "false")
    token = _admin_token(client, app)
    payload = _signup_payload()
    app_id = json_post(client, "/politician/signup", payload).get_json()["applicationId"]
    r = client.post(
        f"/admin/politician-applications/{app_id}/mark-paid",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert r.status_code == 403
