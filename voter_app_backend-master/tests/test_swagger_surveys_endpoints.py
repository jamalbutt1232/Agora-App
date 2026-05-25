"""Integration tests for Swagger Surveys endpoints."""
import pytest

from tests.conftest import assert_safe_api_response, form_post

SURVEY_ENDPOINTS = ["/user/getSurveys", "/user/voteOnSurvey"]


@pytest.mark.integration
@pytest.mark.parametrize("path", SURVEY_ENDPOINTS)
def test_survey_endpoints_require_auth(client, require_db, path):
    r = form_post(client, path, {"userID": "1"})
    assert_safe_api_response(r, allowed_status=(403,))


@pytest.mark.integration
def test_get_surveys_with_token(
    client, require_db, verified_test_user, auth_token
):
    r = form_post(
        client,
        "/user/getSurveys",
        {"userID": verified_test_user["userID"]},
        token=auth_token,
    )
    data = assert_safe_api_response(r, allowed_status=(200,))
    assert isinstance(data, list)


@pytest.mark.integration
def test_vote_on_survey_missing_fields_returns_400(
    client, require_db, auth_token
):
    r = form_post(client, "/user/voteOnSurvey", {}, token=auth_token)
    assert_safe_api_response(r, allowed_status=(400,))


@pytest.mark.integration
def test_vote_on_survey_valid_or_duplicate(
    client,
    require_db,
    verified_test_user,
    auth_token,
    existing_survey,
):
    payload = {
        "sID": existing_survey["surveyID"],
        "userID": verified_test_user["userID"],
        "vote": "1",
    }
    r = form_post(client, "/user/voteOnSurvey", payload, token=auth_token)
    data = assert_safe_api_response(r, allowed_status=(200, 400))
    if r.status_code == 400:
        assert data.get("error") in (
            "quiz expired or not active",
            "invalid response value",
        )
    else:
        assert data.get("message") in ("vote casted", "response saved")
