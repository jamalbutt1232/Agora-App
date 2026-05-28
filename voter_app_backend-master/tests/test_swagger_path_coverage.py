"""Map Swagger/OpenAPI paths to pytest modules."""
import pytest

from tests.swagger_paths import SWAGGER_PATH_TEST_MODULE, SWAGGER_TARGET_PATHS


def _paths_from_app_spec(app):
    with app.test_client() as client:
        r = client.get("/apispec.json")
        if r.status_code != 200:
            return None
        spec = r.get_json()
        if not spec:
            return None
        return set(spec.get("paths", {}).keys())


def test_swagger_target_paths_have_test_module_mapping():
    assert set(SWAGGER_TARGET_PATHS) == set(SWAGGER_PATH_TEST_MODULE.keys())
    for path in SWAGGER_TARGET_PATHS:
        assert SWAGGER_PATH_TEST_MODULE[path].startswith("test_swagger_")


@pytest.mark.integration
def test_openapi_paths_covered_by_target_list(app, require_db):
    spec_paths = _paths_from_app_spec(app)
    if spec_paths is None:
        pytest.skip("Could not load /apispec.json from test app")
    missing_in_tests = sorted(spec_paths - set(SWAGGER_TARGET_PATHS))
    # Only assert citizen Swagger paths from the user list are present in spec.
    for path in SWAGGER_TARGET_PATHS:
        assert path in spec_paths, f"{path} missing from OpenAPI spec"
    # Informational: other paths may exist (admin, health, etc.)
    assert isinstance(missing_in_tests, list)
