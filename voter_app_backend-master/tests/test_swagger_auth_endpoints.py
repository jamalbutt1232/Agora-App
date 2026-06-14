"""Integration tests for Swagger Auth endpoints."""
import uuid
from unittest.mock import patch

import pytest

from tests.conftest import (
    assert_safe_api_response,
    db_fetch_one,
    form_post,
    json_post,
    signup_and_verify_user,
    signup_consent_fields,
)


@pytest.mark.integration
class TestAuthProvincesCities:
    def test_provinces_returns_list(self, client, require_db):
        r = form_post(client, "/auth/provinces", {})
        data = assert_safe_api_response(r, allowed_status=(200,))
        assert isinstance(data, list)
        if data:
            assert "provinceID" in data[0] or "name" in data[0]

    def test_cities_missing_province_returns_400(self, client, require_db):
        r = form_post(client, "/auth/cities", {})
        assert_safe_api_response(r, allowed_status=(400,))

    def test_cities_valid_province_returns_200(self, client, require_db, sample_geo):
        r = form_post(
            client,
            "/auth/cities",
            {"provinceID": sample_geo["provinceID"]},
        )
        data = assert_safe_api_response(r, allowed_status=(200,))
        assert isinstance(data, list)

    def test_city_by_id_valid(self, client, require_db, sample_geo):
        r = form_post(client, "/auth/cityById", {"cityID": sample_geo["cityID"]})
        data = assert_safe_api_response(r, allowed_status=(200,))
        assert data is not None
        assert str(data.get("cityID", "")) == sample_geo["cityID"]

    def test_city_by_id_invalid_returns_safe_error(self, client, require_db):
        r = form_post(client, "/auth/cityById", {"cityID": "999999999"})
        assert_safe_api_response(r, allowed_status=(400, 404))


@pytest.mark.integration
class TestAuthSignupVerifyLogin:
    def test_signup_missing_fields_returns_400(self, client, require_db):
        r = form_post(client, "/auth/signup", {"email": "only@example.com"})
        assert_safe_api_response(r, allowed_status=(400,))

    def test_signup_valid_creates_user(
        self, app, client, require_db, unique_email, sample_geo
    ):
        r = form_post(
            client,
            "/auth/signup",
            {
                "uName": "PyTest User",
                "email": unique_email,
                "cID": sample_geo["cityID"],
                "provinceID": sample_geo["provinceID"],
                "age": "25",
                "dob": "2000-01-15",
                "pass": "TestPass123!",
                "gender": "m",
                "privacyAccepted": "1",
                "dataProcessingConsent": "1",
                "termsAccepted": "1",
            },
        )
        assert r.status_code == 200
        row = db_fetch_one(
            app,
            "SELECT userID FROM users WHERE email = %(email)s",
            {"email": unique_email},
        )
        assert row is not None

    def test_signup_duplicate_email_fails(
        self, app, client, require_db, unique_email, sample_geo
    ):
        body = {
            "uName": "PyTest User",
            "email": unique_email,
            "cID": sample_geo["cityID"],
            "provinceID": sample_geo["provinceID"],
            "age": "25",
            "dob": "2000-01-15",
            "pass": "TestPass123!",
            "gender": "m",
            **signup_consent_fields(),
        }
        assert form_post(client, "/auth/signup", body).status_code == 200
        r2 = form_post(client, "/auth/signup", body)
        assert_safe_api_response(r2, allowed_status=(400, 500))

    def test_verify_wrong_code_fails(self, client, require_db, unique_email, sample_geo):
        form_post(
            client,
            "/auth/signup",
            {
                "uName": "PyTest",
                "email": unique_email,
                "cID": sample_geo["cityID"],
                "provinceID": sample_geo["provinceID"],
                "age": "25",
                "dob": "2000-01-15",
                "pass": "TestPass123!",
                **signup_consent_fields(),
            },
        )
        r = form_post(
            client,
            "/auth/verify",
            {"email": unique_email, "vCode": "000000"},
        )
        data = assert_safe_api_response(r, allowed_status=(200,))
        assert data.get("rows affected", 0) < 1

    def test_verify_correct_code(
        self, app, client, require_db, unique_email, sample_geo
    ):
        form_post(
            client,
            "/auth/signup",
            {
                "uName": "PyTest",
                "email": unique_email,
                "cID": sample_geo["cityID"],
                "provinceID": sample_geo["provinceID"],
                "age": "25",
                "dob": "2000-01-15",
                "pass": "TestPass123!",
                **signup_consent_fields(),
            },
        )
        row = db_fetch_one(
            app,
            "SELECT vCode FROM users WHERE email = %(email)s",
            {"email": unique_email},
        )
        r = form_post(
            client,
            "/auth/verify",
            {"email": unique_email, "vCode": str(row["vCode"])},
        )
        assert r.status_code == 200
        assert r.get_json().get("rows affected", 0) >= 1

    def test_login_empty_fields(self, client, require_db):
        r = form_post(client, "/auth/login", {})
        assert_safe_api_response(r, allowed_status=(400,))

    def test_login_wrong_password(self, client, require_db, verified_test_user):
        r = form_post(
            client,
            "/auth/login",
            {
                "email": verified_test_user["email"],
                "pass": "WrongPassword!",
            },
        )
        assert_safe_api_response(r, allowed_status=(401,))

    def test_login_unverified_user_fails(
        self, app, client, require_db, unique_email, sample_geo
    ):
        form_post(
            client,
            "/auth/signup",
            {
                "uName": "PyTest",
                "email": unique_email,
                "cID": sample_geo["cityID"],
                "provinceID": sample_geo["provinceID"],
                "age": "25",
                "dob": "2000-01-15",
                "pass": "TestPass123!",
                **signup_consent_fields(),
            },
        )
        r = form_post(
            client,
            "/auth/login",
            {"email": unique_email, "pass": "TestPass123!"},
        )
        assert_safe_api_response(r, allowed_status=(401,))

    def test_login_verified_returns_token(self, client, require_db, verified_test_user):
        r = form_post(
            client,
            "/auth/login",
            {
                "email": verified_test_user["email"],
                "pass": verified_test_user["password"],
            },
        )
        data = assert_safe_api_response(r, allowed_status=(200,))
        assert "token" in data
        assert data.get("userID") is not None


@pytest.mark.integration
class TestAuthPasswordReset:
    def test_request_reset_unknown_email(self, client, require_db):
        r = form_post(client, "/auth/requestReset", {"email": "nobody@example.com"})
        data = assert_safe_api_response(r, allowed_status=(404,))
        assert data.get("error") == "No account exists with this email."

    def test_request_reset_known_email(
        self, app, client, require_db, verified_test_user
    ):
        r = form_post(
            client,
            "/auth/requestReset",
            {"email": verified_test_user["email"]},
        )
        assert_safe_api_response(r, allowed_status=(200,))
        row = db_fetch_one(
            app,
            "SELECT vCode FROM users WHERE email = %(email)s",
            {"email": verified_test_user["email"]},
        )
        assert row and row.get("vCode") is not None

    def test_reset_password_wrong_code(self, client, require_db, verified_test_user):
        r = form_post(
            client,
            "/auth/resetPassword",
            {
                "email": verified_test_user["email"],
                "vCode": "000000",
                "password": "NewPass456!",
            },
        )
        data = assert_safe_api_response(r, allowed_status=(200,))
        assert data.get("error")

    def test_reset_password_correct_code(
        self, app, client, require_db, unique_email, sample_geo
    ):
        user = signup_and_verify_user(
            app,
            client,
            email=unique_email,
            password="OldPass123!",
            sample_geo=sample_geo,
        )
        form_post(client, "/auth/requestReset", {"email": user["email"]})
        row = db_fetch_one(
            app,
            "SELECT vCode FROM users WHERE email = %(email)s",
            {"email": user["email"]},
        )
        new_pass = "NewPass456!"
        r = form_post(
            client,
            "/auth/resetPassword",
            {
                "email": user["email"],
                "vCode": str(row["vCode"]),
                "password": new_pass,
            },
        )
        assert_safe_api_response(r, allowed_status=(200,))
        r_login = form_post(
            client,
            "/auth/login",
            {"email": user["email"], "pass": new_pass},
        )
        assert r_login.status_code == 200


@pytest.mark.integration
class TestAuthGoogle:
    def test_google_missing_id_token(self, client, require_db):
        r = json_post(client, "/auth/google", {})
        assert_safe_api_response(r, allowed_status=(400,))

    def test_google_invalid_id_token(self, client, require_db):
        r = json_post(client, "/auth/google", {"idToken": "not-a-real-token"})
        assert_safe_api_response(r, allowed_status=(401, 400, 500))

    @patch("logic.userAuth.verify_google_id_token")
    def test_google_valid_mock_token(
        self, mock_verify, client, require_db, unique_email
    ):
        mock_verify.return_value = {
            "googleId": f"gid_{uuid.uuid4().hex}",
            "email": unique_email,
            "email_verified": True,
            "name": "Google Test",
            "picture": None,
        }
        r = json_post(client, "/auth/google", {"idToken": "mock-valid-token"})
        if r.status_code == 500:
            print("POST /auth/google 500 response:", r.get_json())
        data = assert_safe_api_response(r, allowed_status=(200,))
        assert "token" in data
        assert data.get("email") == unique_email

    def test_complete_google_profile_missing_token(self, client, require_db, sample_geo):
        r = json_post(
            client,
            "/auth/completeGoogleProfile",
            {
                "age": "25",
                "gender": "m",
                "provinceID": sample_geo["provinceID"],
                "cityID": sample_geo["cityID"],
            },
        )
        assert_safe_api_response(r, allowed_status=(403,))

    @patch("logic.userAuth.verify_google_id_token")
    def test_complete_google_profile_with_token(
        self,
        mock_verify,
        client,
        require_db,
        sample_geo,
        unique_email,
    ):
        mock_verify.return_value = {
            "googleId": f"gid_prof_{uuid.uuid4().hex}",
            "email": unique_email,
            "email_verified": True,
            "name": "Google Profile Test",
            "picture": None,
        }
        r_auth = json_post(client, "/auth/google", {"idToken": "mock-token"})
        if r_auth.status_code == 500:
            print("POST /auth/google 500 response:", r_auth.get_json())
        assert r_auth.status_code == 200
        token = r_auth.get_json()["token"]
        r = json_post(
            client,
            "/auth/completeGoogleProfile",
            {
                "age": "25",
                "gender": "m",
                "provinceID": sample_geo["provinceID"],
                "cityID": sample_geo["cityID"],
            },
            token=token,
        )
        assert_safe_api_response(r, allowed_status=(200, 400))
