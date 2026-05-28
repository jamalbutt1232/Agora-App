"""Unit tests: merged_payload accepts JSON and form."""
import json

import pytest


def test_merged_payload_json_only(client, app):
    with app.test_request_context(
        "/auth/login",
        method="POST",
        data=json.dumps({"email": "a@b.com", "pass": "x"}),
        content_type="application/json",
    ):
        from logic.request_payload import merged_payload

        p = merged_payload()
        assert p["email"] == "a@b.com"
        assert p["pass"] == "x"


def test_merged_payload_form_overrides_json(client, app):
    with app.test_request_context(
        "/auth/login",
        method="POST",
        data={"email": "form@b.com", "pass": "form"},
        content_type="application/x-www-form-urlencoded",
    ):
        from logic.request_payload import merged_payload

        p = merged_payload()
        assert p["email"] == "form@b.com"
