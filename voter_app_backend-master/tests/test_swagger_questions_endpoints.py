"""Integration tests for Swagger Questions endpoints."""
import pytest

from tests.conftest import assert_safe_api_response, form_post

Q_ENDPOINTS = [
    "/user/getQuestionByCity",
    "/user/getQuestionVotes",
    "/user/questionsInCityCount",
    "/user/voteOnQuestion",
]


@pytest.mark.integration
@pytest.mark.parametrize("path", Q_ENDPOINTS)
def test_question_endpoints_require_auth(client, require_db, path):
    r = form_post(client, path, {"userID": "1"})
    assert_safe_api_response(r, allowed_status=(403,))


@pytest.mark.integration
def test_get_question_by_city(
    client,
    require_db,
    auth_token,
    existing_question_poll,
):
    r = form_post(
        client,
        "/user/getQuestionByCity",
        {"cityID": existing_question_poll["cityID"]},
        token=auth_token,
    )
    data = assert_safe_api_response(r, allowed_status=(200,))
    assert isinstance(data, list)


@pytest.mark.integration
def test_questions_in_city_count(client, require_db, auth_token):
    r = form_post(client, "/user/questionsInCityCount", {}, token=auth_token)
    data = assert_safe_api_response(r, allowed_status=(200,))
    assert isinstance(data, list)


@pytest.mark.integration
def test_get_question_votes(
    client,
    require_db,
    auth_token,
    existing_question_poll,
):
    r = form_post(
        client,
        "/user/getQuestionVotes",
        {"qID": existing_question_poll["questionPollID"]},
        token=auth_token,
    )
    assert_safe_api_response(r, allowed_status=(200,))


@pytest.mark.integration
def test_vote_on_question_create_or_update(
    client,
    require_db,
    verified_test_user,
    auth_token,
    existing_question_poll,
):
    payload = {
        "questionID": existing_question_poll["questionPollID"],
        "userID": verified_test_user["userID"],
        "vote": "1",
    }
    r = form_post(client, "/user/voteOnQuestion", payload, token=auth_token)
    data = assert_safe_api_response(r, allowed_status=(200, 400))
    if r.status_code == 400:
        assert data.get("error") in ("quiz expired or not active",)
    else:
        assert data.get("message") in ("vote created", "vote updated")
        assert data.get("action") in ("created", "updated")


@pytest.mark.integration
@pytest.mark.parametrize(
    "payload_field,payload_value",
    [
        ("cityID", "' OR '1'='1"),
        ("qID", "1 OR 1=1"),
        ("questionID", "1; DROP TABLE users;--"),
    ],
)
def test_question_sql_injection_payloads_do_not_crash(
    client,
    require_db,
    auth_token,
    payload_field,
    payload_value,
):
    body = {payload_field: payload_value}
    if payload_field != "cityID":
        body["userID"] = "1"
    path = {
        "cityID": "/user/getQuestionByCity",
        "qID": "/user/getQuestionVotes",
        "questionID": "/user/voteOnQuestion",
    }[payload_field]
    r = form_post(client, path, body, token=auth_token)
    assert_safe_api_response(r, allowed_status=(200, 400, 500))
