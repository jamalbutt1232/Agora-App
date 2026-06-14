"""Shared pytest fixtures for API and DB integration tests."""
from __future__ import annotations

import json
import os
import uuid
from typing import Any

import pytest

# Load .env before setting test defaults
try:
    from dotenv import load_dotenv

    load_dotenv()
except Exception:
    pass

# Minimal env before any logic imports (CI / dev without .env)
os.environ.setdefault("JWT_SECRET", "test-jwt-secret-for-pytest-only")
os.environ.setdefault("MYSQL_HOST", "127.0.0.1")
os.environ.setdefault("MYSQL_PORT", "3306")
os.environ.setdefault("MYSQL_USER", "root")
os.environ.setdefault("MYSQL_PASS", "test")
os.environ.setdefault("MYSQL_DB", "voterapp")
os.environ.setdefault("MYSQL_DATABASE", os.environ.get("MYSQL_DB", "voterapp"))
os.environ.setdefault("SKIP_SIGNUP_EMAIL", "1")
os.environ.setdefault(
    "GOOGLE_WEB_CLIENT_ID",
    "test-client-id.apps.googleusercontent.com",
)
os.environ.setdefault("REDISTOGO_URL", "redis://localhost:6379")


@pytest.fixture(scope="session")
def app():
    from main import app as flask_app

    flask_app.config["TESTING"] = True
    return flask_app


@pytest.fixture
def client(app):
    return app.test_client()


def _mysql_reachable() -> bool:
    try:
        from logic.db import DB

        conn = DB.connection.get_connection()
        cur = conn.cursor()
        cur.execute("SELECT 1")
        cur.fetchone()
        conn.close()
        return True
    except Exception as e:
        print("MYSQL DEBUG ERROR:", repr(e))
        return False


@pytest.fixture(scope="session")
def db_available(app):
    with app.app_context():
        return _mysql_reachable()


@pytest.fixture
def require_db(db_available):
    if not db_available:
        pytest.skip("MySQL not reachable — set MYSQL_* in .env and load sql/schema.sql")


@pytest.fixture
def unique_email():
    return f"pytest_{uuid.uuid4().hex[:12]}@example.com"


@pytest.fixture
def sample_geo(app, require_db):
    """First province + city from DB for signup integration tests."""
    from logic.db import DB

    with app.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor(dictionary=True)

        try:
            cur.execute(
                "SELECT provinceID FROM province ORDER BY provinceID LIMIT 1"
            )
            prov = cur.fetchone()

            if not prov:
                pytest.skip("No provinces in DB — import sql/schema.sql")

            pid = int(prov["provinceID"])

            cur.execute(
                "SELECT cityID, provinceID FROM city WHERE provinceID = %s LIMIT 1",
                (pid,),
            )
            city = cur.fetchone()

            if not city:
                pytest.skip("No cities for province — import sql/schema.sql")

            return {
                "provinceID": str(city["provinceID"]),
                "cityID": str(city["cityID"]),
            }

        finally:
            conn.close()


def form_post(client, path: str, data: dict | None = None, token: str | None = None):
    headers = {"Content-Type": "application/x-www-form-urlencoded"}

    if token:
        headers["Authorization"] = f"Bearer {token}"

    body = ""

    if data:
        from urllib.parse import urlencode

        body = urlencode(data)

    return client.post(path, data=body, headers=headers)


def json_post(client, path: str, payload: dict, token: str | None = None):
    headers = {"Content-Type": "application/json"}

    if token:
        headers["Authorization"] = f"Bearer {token}"

    return client.post(path, json=payload, headers=headers)


def db_fetch_one(app, sql: str, params: dict | None = None) -> dict | None:
    """Run a parameterized SELECT; requires Flask app context."""
    from logic.db import DB

    with app.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor(dictionary=True)
        try:
            cur.execute(sql, params or {})
            return cur.fetchone()
        finally:
            conn.close()


def db_fetch_all(app, sql: str, params: dict | None = None) -> list[dict]:
    from logic.db import DB

    with app.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor(dictionary=True)
        try:
            cur.execute(sql, params or {})
            return cur.fetchall()
        finally:
            conn.close()


def assert_safe_api_response(
    response,
    *,
    allowed_status: tuple[int, ...] = (200, 400, 401, 403, 404, 409, 500),
) -> Any:
    """Assert HTTP status is safe and body does not leak secrets/tracebacks."""
    assert response.status_code in allowed_status
    raw = response.get_data(as_text=True) or ""
    lowered = raw.lower()
    assert "traceback" not in lowered
    assert "passwordhash" not in lowered
    assert "mysql.connector" not in lowered
    try:
        return response.get_json()
    except Exception:
        return None


def signup_consent_fields() -> dict[str, str]:
    return {
        "privacyAccepted": "1",
        "dataProcessingConsent": "1",
        "termsAccepted": "1",
        "notificationsConsent": "0",
    }


def signup_and_verify_user(
    app,
    client,
    *,
    email: str,
    password: str,
    sample_geo: dict,
    u_name: str = "PyTest User",
) -> dict:
    """Create a verified test-only user via public auth endpoints."""
    body = {
        "uName": u_name,
        "email": email,
        "cID": sample_geo["cityID"],
        "provinceID": sample_geo["provinceID"],
        "age": "25",
        "dob": "2000-01-15",
        "pass": password,
        "gender": "m",
        **signup_consent_fields(),
    }
    r = form_post(client, "/auth/signup", body)
    assert r.status_code == 200, r.get_json()

    row = db_fetch_one(
        app,
        "SELECT vCode, verified FROM users WHERE email = %(email)s",
        {"email": email},
    )
    assert row is not None
    v_code = str(row["vCode"])

    r = form_post(client, "/auth/verify", {"email": email, "vCode": v_code})
    assert r.status_code == 200
    assert r.get_json().get("rows affected", 0) >= 1

    r = form_post(client, "/auth/login", {"email": email, "pass": password})
    assert r.status_code == 200, r.get_json()
    data = r.get_json()
    assert "token" in data
    return {
        "email": email,
        "password": password,
        "token": data["token"],
        "userID": str(data["userID"]),
        "cityID": str(data.get("cityID", sample_geo["cityID"])),
        "provinceID": str(sample_geo["provinceID"]),
    }


@pytest.fixture
def verified_test_user(app, client, require_db, sample_geo, unique_email):
    password = "TestPass123!"
    return signup_and_verify_user(
        app,
        client,
        email=unique_email,
        password=password,
        sample_geo=sample_geo,
    )


@pytest.fixture
def auth_token(verified_test_user):
    return verified_test_user["token"]


@pytest.fixture
def auth_headers(auth_token):
    return {
        "Authorization": f"Bearer {auth_token}",
        "Content-Type": "application/x-www-form-urlencoded",
    }


@pytest.fixture
def existing_public_figure(app, require_db):
    row = db_fetch_one(
        app,
        "SELECT figureID FROM publicFigure ORDER BY figureID LIMIT 1",
    )
    if not row:
        pytest.skip("No public figures in DB — seed publicFigure data for full tests")
    return {"figureID": str(row["figureID"])}


@pytest.fixture
def existing_question_poll(app, require_db):
    row = db_fetch_one(
        app,
        """
        SELECT qp.questionPollID, qpl.cityID
        FROM questionPoll qp
        JOIN questionPollLocations qpl
          ON qp.questionPollID = qpl.questionPollID
        WHERE qp.isActive = 1
        ORDER BY qp.questionPollID
        LIMIT 1
        """,
    )
    if not row:
        pytest.skip(
            "No active question polls in DB — seed questionPoll data for full tests"
        )
    return {
        "questionPollID": str(row["questionPollID"]),
        "cityID": str(row["cityID"]),
    }


@pytest.fixture
def existing_survey(app, require_db):
    row = db_fetch_one(
        app,
        "SELECT surveyID FROM survey ORDER BY surveyID LIMIT 1",
    )
    if not row:
        pytest.skip("No surveys in DB — seed survey data for full tests")
    return {"surveyID": str(row["surveyID"])}