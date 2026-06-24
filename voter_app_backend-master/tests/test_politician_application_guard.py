"""Politician application duplicate submission guards."""
from __future__ import annotations

import pytest

from logic.politician_application_guard import DUPLICATE_APPLICATION_ERROR
from tests.conftest import db_fetch_one, json_post
from tests.test_politician_milestone4 import (
    _politician_email,
    _signup_payload,
    admin_token,
    politician_tables,
)


def test_linked_citizen_duplicate_application_blocked(
    client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    payload = _signup_payload(_politician_email())
    assert (
        json_post(
            client,
            "/politician/signup",
            payload,
            token=verified_test_user["token"],
        ).status_code
        == 200
    )

    dup = json_post(
        client,
        "/politician/signup",
        _signup_payload(_politician_email()),
        token=verified_test_user["token"],
    )
    assert dup.status_code == 409
    assert dup.get_json().get("error") == DUPLICATE_APPLICATION_ERROR


def test_linked_citizen_pending_status_blocks_resubmit(
    app, client, politician_tables, verified_test_user, monkeypatch
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    email = _politician_email()
    signup = json_post(
        client,
        "/politician/signup",
        _signup_payload(email),
        token=verified_test_user["token"],
    )
    assert signup.status_code == 200, signup.get_json()
    app_id = signup.get_json()["applicationId"]

    row = db_fetch_one(
        app,
        "SELECT accountStatus FROM politicianAccount WHERE politicianID = %(id)s",
        {"id": app_id},
    )
    assert row is not None
    assert row["accountStatus"] == "payment_pending"

    dup = json_post(
        client,
        "/politician/signup",
        _signup_payload(_politician_email()),
        token=verified_test_user["token"],
    )
    assert dup.status_code == 409
    assert dup.get_json().get("error") == DUPLICATE_APPLICATION_ERROR


def test_rejected_application_allows_resubmit(
    client, politician_tables, verified_test_user, admin_token, monkeypatch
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

    headers = {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}
    reject = client.post(
        f"/admin/politician-applications/{app_id}/reject",
        headers=headers,
        json={"internalNotes": "Insufficient documentation"},
    )
    assert reject.status_code == 200
    assert reject.get_json()["status"] == "rejected"

    resubmit = json_post(
        client,
        "/politician/signup",
        _signup_payload(email),
        token=verified_test_user["token"],
    )
    assert resubmit.status_code == 200, resubmit.get_json()
    assert resubmit.get_json().get("applicationId")
    assert resubmit.get_json()["applicationId"] != app_id


def test_verified_application_blocks_resubmit(
    app,
    client,
    politician_tables,
    verified_test_user,
    admin_token,
    monkeypatch,
):
    monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
    email = _politician_email()
    signup = json_post(
        client,
        "/politician/signup",
        _signup_payload(email),
        token=verified_test_user["token"],
    )
    assert signup.status_code == 200, signup.get_json()
    app_id = signup.get_json()["applicationId"]
    headers = {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}

    client.post(f"/admin/politician-applications/{app_id}/mark-paid", headers=headers)
    approve = client.post(
        f"/admin/politician-applications/{app_id}/approve",
        headers=headers,
        json={"internalNotes": "Approved for test"},
    )
    assert approve.status_code == 200, approve.get_json()

    row = db_fetch_one(
        app,
        "SELECT accountStatus FROM politicianAccount WHERE politicianID = %(id)s",
        {"id": app_id},
    )
    assert row is not None
    assert row["accountStatus"] == "verified"

    dup = json_post(
        client,
        "/politician/signup",
        _signup_payload(_politician_email()),
        token=verified_test_user["token"],
    )
    assert dup.status_code == 409
    assert dup.get_json().get("error") == DUPLICATE_APPLICATION_ERROR
