"""Integration: signup → verify → login → protected route."""
import pytest

from logic.db import DB
from tests.conftest import form_post, signup_consent_fields


@pytest.mark.integration
def test_signup_verify_login_and_protected_stats(
    app, client, require_db, unique_email, sample_geo
):
    password = "TestPass123!"
    signup_body = {
        "uName": "PyTest User",
        "email": unique_email,
        "cID": sample_geo["cityID"],
        "provinceID": sample_geo["provinceID"],
        "age": "25",
        "dob": "2000-01-15",
        "pass": password,
        "gender": "m",
        **signup_consent_fields(),
    }
    r = form_post(client, "/auth/signup", signup_body)
    assert r.status_code == 200, r.get_json()
    assert r.get_json().get("rows affected", 0) >= 1

    with app.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor(dictionary=True)
        try:
            cur.execute(
                "SELECT vCode, verified FROM users WHERE email = %s",
                (unique_email,),
            )
            row = cur.fetchone()
            assert row is not None
            v_code = str(row["vCode"])
        finally:
            conn.close()

    r = form_post(
        client,
        "/auth/verify",
        {"email": unique_email, "vCode": v_code},
    )
    assert r.status_code == 200
    assert r.get_json().get("rows affected", 0) >= 1

    r = form_post(
        client,
        "/auth/login",
        {"email": unique_email, "pass": password},
    )
    assert r.status_code == 200
    login_data = r.get_json()
    assert "token" in login_data
    assert login_data.get("userID") is not None
    token = login_data["token"]
    city_id = str(login_data.get("cityID", sample_geo["cityID"]))

    r = form_post(
        client,
        "/user/getDBstats",
        {"cityID": city_id},
        token=token,
    )
    assert r.status_code == 200
    stats = r.get_json()
    assert stats is not None
    assert "error" not in stats or stats.get("error") is None
