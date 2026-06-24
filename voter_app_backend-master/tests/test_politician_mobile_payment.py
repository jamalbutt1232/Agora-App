"""Mobile politician payment — citizen-authenticated checkout and status."""
from __future__ import annotations

from unittest.mock import patch

import pytest

from tests.conftest import db_fetch_one, form_post, json_post
from tests.test_politician_milestone4 import _signup_payload, politician_tables


def _signup_linked(client, citizen_token: str) -> tuple[dict, int]:
    payload = _signup_payload()
    signup = json_post(
        client,
        "/politician/signup",
        payload,
        token=citizen_token,
    )
    assert signup.status_code == 200, signup.get_json()
    return payload, signup.get_json()["applicationId"]


def test_no_application_cannot_create_checkout(
    client, politician_tables, verified_test_user
):
    r = client.post(
        "/politician/payment/create-checkout-session",
        headers={"Authorization": f"Bearer {verified_test_user['token']}"},
        json={},
    )
    assert r.status_code == 404
    assert "no politician application" in r.get_json().get("error", "").lower()


def test_payment_status_without_application(
    client, politician_tables, verified_test_user
):
    r = client.get(
        "/politician/payment/status",
        headers={"Authorization": f"Bearer {verified_test_user['token']}"},
    )
    assert r.status_code == 200
    body = r.get_json()
    assert body["applicationSubmitted"] is False
    assert body["canPay"] is False


def test_unpaid_application_can_create_checkout_session(
    client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_fake")
    _payload, app_id = _signup_linked(client, verified_test_user["token"])

    mock_session = type(
        "S",
        (),
        {
            "id": "cs_mobile_test_1",
            "url": "https://checkout.stripe.com/c/pay/cs_mobile_test_1",
            "payment_intent": None,
            "customer": None,
        },
    )()

    with patch("logic.politician_stripe.stripe_configured", return_value=True):
        with patch(
            "logic.politician_stripe.stripe.checkout.Session.create",
            return_value=mock_session,
        ):
            r = client.post(
                "/politician/payment/create-checkout-session",
                headers={"Authorization": f"Bearer {verified_test_user['token']}"},
                json={"applicationId": app_id},
            )

    assert r.status_code == 200, r.get_json()
    body = r.get_json()
    assert body["checkoutUrl"] == "https://checkout.stripe.com/c/pay/cs_mobile_test_1"
    assert body["sessionId"] == "cs_mobile_test_1"
    assert "sk_test" not in str(body)


def test_already_paid_cannot_create_duplicate_session(
    client, politician_tables, verified_test_user, monkeypatch, app
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_fake")
    _payload, app_id = _signup_linked(client, verified_test_user["token"])

    from logic.db import DB

    with app.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor()
        cur.execute(
            """
            UPDATE politicianAccount
            SET paymentStatus = 'paid', accountStatus = 'pending_verification'
            WHERE politicianID = %(id)s
            """,
            {"id": app_id},
        )
        conn.commit()
        conn.close()

    with patch("logic.politician_stripe.stripe_configured", return_value=True):
        r = client.post(
            "/politician/payment/create-checkout-session",
            headers={"Authorization": f"Bearer {verified_test_user['token']}"},
            json={"applicationId": app_id},
        )
    assert r.status_code == 409
    assert r.get_json().get("alreadyPaid") is True


def test_cannot_pay_for_another_users_application(
    client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    _payload, app_id = _signup_linked(client, verified_test_user["token"])

    other = json_post(client, "/auth/signup", {
        "uName": "Other Citizen",
        "email": f"other_{app_id}@test.com",
        "pass": "TestPass123!",
        "gender": "M",
        "age": "25",
        "cID": "1",
        "provinceID": "1",
        "privacyAccepted": "1",
        "dataProcessingConsent": "1",
        "termsAccepted": "1",
    })
    if other.status_code != 200:
        pytest.skip("Could not create second citizen for ownership test")

    other_login = form_post(
        client,
        "/auth/login",
        {"email": f"other_{app_id}@test.com", "pass": "TestPass123!"},
    )
    if other_login.status_code != 200:
        pytest.skip("Could not login second citizen")

    other_token = other_login.get_json()["token"]
    r = client.post(
        "/politician/payment/create-checkout-session",
        headers={"Authorization": f"Bearer {other_token}"},
        json={"applicationId": app_id},
    )
    assert r.status_code == 404


def test_payment_status_returns_correct_states(
    client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    _payload, app_id = _signup_linked(client, verified_test_user["token"])

    r = client.get(
        "/politician/payment/status",
        headers={"Authorization": f"Bearer {verified_test_user['token']}"},
        query_string={"applicationId": app_id},
    )
    assert r.status_code == 200
    body = r.get_json()
    assert body["applicationSubmitted"] is True
    assert body["applicationId"] == app_id
    assert body["paymentStatus"] == "unpaid"
    assert body["applicationStatus"] == "payment_pending"
    assert body["paymentRequired"] is True
    assert body["canPay"] is True
    assert body["amount"] == 5000
    assert body["currency"] == "eur"


def test_mobile_checkout_accepts_client_redirect_urls(
    client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_fake")
    _payload, app_id = _signup_linked(client, verified_test_user["token"])

    expo_success = (
        "exp://127.0.0.1:8081/--/politician/payment/success"
        "?session_id={CHECKOUT_SESSION_ID}"
    )
    expo_cancel = "exp://127.0.0.1:8081/--/politician/payment/cancel"
    captured: dict = {}

    def _fake_create(**kwargs):
        captured.update(kwargs)
        return type(
            "S",
            (),
            {
                "id": "cs_expo_redirect",
                "url": "https://checkout.stripe.com/test",
                "payment_intent": None,
                "customer": None,
            },
        )()

    with patch("logic.politician_stripe.stripe_configured", return_value=True):
        with patch(
            "logic.politician_stripe.stripe.checkout.Session.create",
            side_effect=_fake_create,
        ):
            r = client.post(
                "/politician/payment/create-checkout-session",
                headers={"Authorization": f"Bearer {verified_test_user['token']}"},
                json={
                    "applicationId": app_id,
                    "successUrl": expo_success,
                    "cancelUrl": expo_cancel,
                },
            )
    assert r.status_code == 200, r.get_json()
    assert captured.get("success_url") == expo_success
    assert captured.get("cancel_url") == expo_cancel


def test_mobile_checkout_rejects_partial_redirect_urls(
    client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_fake")
    _payload, app_id = _signup_linked(client, verified_test_user["token"])

    r = client.post(
        "/politician/payment/create-checkout-session",
        headers={"Authorization": f"Bearer {verified_test_user['token']}"},
        json={
            "applicationId": app_id,
            "successUrl": "exp://127.0.0.1:8081/--/politician/payment/success?session_id={CHECKOUT_SESSION_ID}",
        },
    )
    assert r.status_code == 400


def test_signup_creates_payment_pending_before_checkout(
    client, politician_tables, verified_test_user, monkeypatch, app
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    _payload, app_id = _signup_linked(client, verified_test_user["token"])
    row = db_fetch_one(
        app,
        "SELECT accountStatus, paymentStatus FROM politicianAccount WHERE politicianID = %(id)s",
        {"id": app_id},
    )
    assert row is not None
    assert row["accountStatus"] == "payment_pending"
    assert row["paymentStatus"] == "unpaid"


def test_mobile_checkout_uses_mobile_redirect_urls(
    client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_fake")
    monkeypatch.setenv(
        "MOBILE_PAYMENT_SUCCESS_URL",
        "votingapprn://politician/payment/success?session_id={CHECKOUT_SESSION_ID}",
    )
    monkeypatch.setenv("MOBILE_PAYMENT_CANCEL_URL", "votingapprn://politician/payment/cancel")
    _payload, app_id = _signup_linked(client, verified_test_user["token"])

    captured: dict = {}

    def _fake_create(**kwargs):
        captured.update(kwargs)
        return type(
            "S",
            (),
            {
                "id": "cs_redirect_test",
                "url": "https://checkout.stripe.com/test",
                "payment_intent": None,
                "customer": None,
            },
        )()

    with patch("logic.politician_stripe.stripe_configured", return_value=True):
        with patch(
            "logic.politician_stripe.stripe.checkout.Session.create",
            side_effect=_fake_create,
        ):
            r = client.post(
                "/politician/payment/create-checkout-session",
                headers={"Authorization": f"Bearer {verified_test_user['token']}"},
                json={"applicationId": app_id},
            )
    assert r.status_code == 200
    assert "votingapprn://" in captured.get("success_url", "")
    assert "votingapprn://" in captured.get("cancel_url", "")


def test_citizen_can_confirm_payment_session(
    client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    _payload, app_id = _signup_linked(client, verified_test_user["token"])

    with patch(
        "logic.politician_payment_mobile.complete_politician_checkout_session",
        return_value={"ok": True, "status": "pending_verification"},
    ):
        r = client.post(
            "/politician/payment/complete-session",
            headers={"Authorization": f"Bearer {verified_test_user['token']}"},
            json={"sessionId": "cs_mobile_confirm_1", "applicationId": app_id},
        )

    assert r.status_code == 200, r.get_json()
    body = r.get_json()
    assert body["ok"] is True
    assert body["status"] == "pending_verification"


def test_cannot_confirm_payment_for_another_users_application(
    client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    _payload, app_id = _signup_linked(client, verified_test_user["token"])

    other = json_post(
        client,
        "/auth/signup",
        {
            "uName": "Other Citizen 2",
            "email": f"other2_{app_id}@test.com",
            "pass": "TestPass123!",
            "gender": "M",
            "age": "25",
            "cID": "1",
            "provinceID": "1",
            "privacyAccepted": "1",
            "dataProcessingConsent": "1",
            "termsAccepted": "1",
        },
    )
    if other.status_code != 200:
        pytest.skip("Could not create second citizen")

    other_login = form_post(
        client,
        "/auth/login",
        {"email": f"other2_{app_id}@test.com", "pass": "TestPass123!"},
    )
    if other_login.status_code != 200:
        pytest.skip("Could not login second citizen")

    other_token = other_login.get_json()["token"]
    r = client.post(
        "/politician/payment/complete-session",
        headers={"Authorization": f"Bearer {other_token}"},
        json={"sessionId": "cs_mobile_confirm_2", "applicationId": app_id},
    )
    assert r.status_code == 404
