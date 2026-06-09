"""Global error middleware — safe JSON responses, no HTML tracebacks."""
from __future__ import annotations

import mysql.connector
import pytest
from flask_restful import Resource


@pytest.fixture(scope="session", autouse=True)
def probe_routes(app):
    from main import api

    @app.route("/_test/raise")
    def _raise():
        raise RuntimeError("INTERNAL_SECRET_DO_NOT_LEAK")

    @app.route("/_test/db-error")
    def _db_error():
        raise mysql.connector.Error("1062 Duplicate entry 'x'")

    class _RestFail(Resource):
        def get(self):
            raise RuntimeError("REST_RESOURCE_SECRET")

    api.add_resource(_RestFail, "/_test/rest-fail")
    yield


def _assert_safe_json(response, *, status: int):
    assert response.status_code == status
    assert "text/html" not in (response.content_type or "")
    raw = response.get_data(as_text=True) or ""
    assert "traceback" not in raw.lower()
    assert "INTERNAL_SECRET" not in raw
    assert "REST_RESOURCE_SECRET" not in raw
    assert "Duplicate entry" not in raw
    assert "mysql" not in raw.lower()
    data = response.get_json()
    assert isinstance(data, dict)
    assert "error" in data
    assert "requestId" in data
    return data


def test_unhandled_exception_returns_json_500(client):
    r = client.get("/_test/raise")
    data = _assert_safe_json(r, status=500)
    assert data["error"] == "internal server error"


def test_404_returns_json(client):
    r = client.get("/no-such-route-for-error-middleware-test")
    data = _assert_safe_json(r, status=404)
    assert data["error"] == "not found"


def test_db_error_returns_safe_json(client):
    r = client.get("/_test/db-error")
    data = _assert_safe_json(r, status=500)
    assert data["error"] == "SQL query fail"


def test_restful_resource_exception_returns_json(client):
    r = client.get("/_test/rest-fail")
    data = _assert_safe_json(r, status=500)
    assert data["error"] == "internal server error"


def test_request_id_header_on_success(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.headers.get("X-Request-ID")


def test_flask_debug_defaults_off(app):
    from logic.error_middleware import flask_debug_enabled

    assert app.config["DEBUG"] == flask_debug_enabled()
