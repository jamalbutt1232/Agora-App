"""Auth API validation without MySQL (or with DB for geo only)."""
import pytest

from tests.conftest import form_post, json_post


def test_login_empty_body_returns_400(client):
    r = form_post(client, "/auth/login", {})
    assert r.status_code == 400
    assert "error" in r.get_json()


def test_login_unknown_email_returns_401(client, require_db):
    r = form_post(
        client,
        "/auth/login",
        {"email": "nobody@example.com", "pass": "wrong"},
    )
    assert r.status_code == 401
    assert r.get_json().get("error") == "invalid credentials"


def test_signup_missing_fields_returns_400(client):
    r = form_post(client, "/auth/signup", {"email": "a@b.com"})
    assert r.status_code == 400


def test_protected_route_without_token_returns_403(client):
    r = form_post(client, "/user/getDBstats", {"userID": "1"})
    assert r.status_code == 403
    assert "Token" in r.get_json().get("message", "")


def test_protected_route_invalid_token_returns_403(client):
    r = form_post(
        client,
        "/user/getDBstats",
        {"userID": "1"},
        token="not-a-valid-jwt",
    )
    assert r.status_code == 403


def test_google_auth_missing_token(client):
    r = json_post(client, "/auth/google", {})
    assert r.status_code in (400, 401, 500)
    data = r.get_json()
    assert data is not None
    assert "error" in data


@pytest.mark.integration
def test_provinces_returns_list(client, require_db):
    r = form_post(client, "/auth/provinces", {})
    assert r.status_code == 200
    data = r.get_json()
    assert isinstance(data, list)
    if len(data) > 0:
        assert "provinceID" in data[0] or "name" in data[0]


@pytest.mark.integration
def test_cities_requires_province_id(client, require_db):
    r = form_post(client, "/auth/cities", {})
    assert r.status_code == 400
