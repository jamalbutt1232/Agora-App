"""Security validation for Swagger-documented citizen endpoints."""
import pytest

from tests.conftest import assert_safe_api_response, form_post

SQL_PAYLOADS = [
    "' OR '1'='1",
    "1 OR 1=1",
    "1; DROP TABLE users;--",
]

PROTECTED_SAMPLES = [
    ("/user/getPublicFigures", {"userID": "1"}),
    ("/user/getQuestionByCity", {"cityID": "1"}),
    ("/user/getSurveys", {"userID": "1"}),
]


@pytest.mark.integration
@pytest.mark.parametrize("path,body", PROTECTED_SAMPLES)
def test_protected_without_authorization(client, require_db, path, body):
    r = form_post(client, path, body)
    assert_safe_api_response(r, allowed_status=(403,))


@pytest.mark.integration
@pytest.mark.parametrize("path,body", PROTECTED_SAMPLES)
def test_protected_invalid_bearer_token(client, require_db, path, body):
    r = form_post(client, path, body, token="not.a.valid.jwt")
    assert_safe_api_response(r, allowed_status=(403,))


@pytest.mark.integration
@pytest.mark.parametrize("injection", SQL_PAYLOADS)
def test_login_sql_injection_does_not_crash(client, require_db, injection):
    r = form_post(
        client,
        "/auth/login",
        {"email": injection, "pass": injection},
    )
    assert_safe_api_response(r, allowed_status=(400, 401, 500))


@pytest.mark.integration
@pytest.mark.parametrize("injection", SQL_PAYLOADS)
def test_signup_sql_injection_does_not_crash(
    client, require_db, sample_geo, injection
):
    r = form_post(
        client,
        "/auth/signup",
        {
            "uName": injection,
            "email": f"pytest_{injection[:8]}@example.com",
            "cID": sample_geo["cityID"],
            "provinceID": sample_geo["provinceID"],
            "age": "25",
            "dob": "2000-01-15",
            "pass": "TestPass123!",
        },
    )
    assert_safe_api_response(r, allowed_status=(200, 400, 500))
