"""Smoke: critical routes are registered on the Flask app."""


EXPECTED_PATHS = {
    "/",
    "/health",
    "/auth/login",
    "/auth/signup",
    "/auth/verify",
    "/auth/resendVerification",
    "/auth/requestReset",
    "/auth/resetPassword",
    "/auth/provinces",
    "/auth/cities",
    "/auth/cityById",
    "/auth/google",
    "/auth/completeGoogleProfile",
    "/admin/login",
    "/user/getDBstats",
    "/user/getPublicFigures",
    "/user/getAllQuestions",
    "/user/getSurveys",
    "/user/changeDetails",
    "/media/presigned-upload",
}


def test_critical_routes_registered(app):
    rules = {rule.rule for rule in app.url_map.iter_rules()}
    missing = EXPECTED_PATHS - rules
    assert not missing, f"Missing routes: {sorted(missing)}"
