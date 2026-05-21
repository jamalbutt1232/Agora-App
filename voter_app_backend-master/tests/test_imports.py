"""Smoke tests: blueprints and split modules import without error."""
import os

# Minimal env so app_config can load during imports in CI/dev without .env
os.environ.setdefault("JWT_SECRET", "test-jwt-secret-for-pytest")
os.environ.setdefault("MYSQL_PASS", "test")
os.environ.setdefault("GOOGLE_WEB_CLIENT_ID", "test-client.apps.googleusercontent.com")


def test_user_and_admin_blueprints_import():
    from logic.userCore import userCoreBp
    from logic.adminCore import adminCoreBp

    assert userCoreBp.name == "user_core"
    assert adminCoreBp.name == "admin_core"


def test_split_user_figure_modules_import():
    from logic.user_figures import register_user_figure_routes
    from logic.user_figures_browse import getPublicFigure
    from logic.user_figures_vote import voteOnPublicFigure
    from logic.user_figures_favourites import getFavPublicFigure
    from logic.user_figures_ranking import mostLikedDisliked

    assert register_user_figure_routes is not None
    assert getPublicFigure is not None
    assert voteOnPublicFigure is not None
    assert getFavPublicFigure is not None
    assert mostLikedDisliked is not None


def test_google_auth_module_import():
    from logic.google_auth import verify_google_id_token, user_needs_profile
    from logic.userAuth import googleAuth, completeGoogleProfile

    assert verify_google_id_token is not None
    assert user_needs_profile is not None
    assert googleAuth is not None
    assert completeGoogleProfile is not None


def test_geo_and_subscriptions_import():
    from logic.geo_public import listProvinces, register_geo_public_routes
    from logic.user_subscriptions import (
        cancelSubscription,
        register_user_subscription_routes,
    )

    assert listProvinces is not None
    assert register_geo_public_routes is not None
    assert cancelSubscription is not None
    assert register_user_subscription_routes is not None
