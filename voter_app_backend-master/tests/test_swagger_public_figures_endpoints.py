"""Integration tests for Swagger Public Figures endpoints."""
import pytest

from tests.conftest import assert_safe_api_response, form_post

PF_ENDPOINTS = [
    "/user/getPublicFigures",
    "/user/getPublicFigureVotes",
    "/user/getPublicFigureTrend",
    "/user/likesDislikesRanking",
    "/user/voteOnPublicFigure",
]


@pytest.mark.integration
@pytest.mark.parametrize("path", PF_ENDPOINTS)
def test_public_figure_endpoints_require_auth(client, require_db, path):
    r = form_post(client, path, {"userID": "1"})
    assert_safe_api_response(r, allowed_status=(403,))


@pytest.mark.integration
def test_get_public_figures_with_token(
    client, require_db, verified_test_user, auth_token
):
    r = form_post(
        client,
        "/user/getPublicFigures",
        {"userID": verified_test_user["userID"]},
        token=auth_token,
    )
    data = assert_safe_api_response(r, allowed_status=(200,))
    assert isinstance(data, list)


@pytest.mark.integration
def test_get_public_figure_votes_and_trend(
    client,
    require_db,
    verified_test_user,
    auth_token,
    existing_public_figure,
):
    pf_id = existing_public_figure["figureID"]
    r_votes = form_post(
        client,
        "/user/getPublicFigureVotes",
        {"figureID": pf_id},
        token=auth_token,
    )
    assert_safe_api_response(r_votes, allowed_status=(200,))

    r_trend = form_post(
        client,
        "/user/getPublicFigureTrend",
        {"figureID": pf_id},
        token=auth_token,
    )
    assert_safe_api_response(r_trend, allowed_status=(200,))


@pytest.mark.integration
def test_likes_dislikes_ranking(
    client,
    require_db,
    auth_token,
    existing_public_figure,
):
    r = form_post(
        client,
        "/user/likesDislikesRanking",
        {"pfID": existing_public_figure["figureID"]},
        token=auth_token,
    )
    data = assert_safe_api_response(r, allowed_status=(200,))
    assert isinstance(data, list)


@pytest.mark.integration
def test_vote_on_public_figure_create_or_update(
    client,
    require_db,
    verified_test_user,
    auth_token,
    existing_public_figure,
):
    payload = {
        "figureID": existing_public_figure["figureID"],
        "userID": verified_test_user["userID"],
        "vote": "1",
        "goldenVote": "0",
    }
    r = form_post(client, "/user/voteOnPublicFigure", payload, token=auth_token)
    data = assert_safe_api_response(r, allowed_status=(200, 400))
    if r.status_code == 400:
        assert data.get("error") in (
            "user out of daily votes",
            "Golden vote already casted",
        )
    else:
        assert data.get("message") in ("vote created", "vote updated")
        assert data.get("action") in ("created", "updated")
        assert "votes remaining" in data
