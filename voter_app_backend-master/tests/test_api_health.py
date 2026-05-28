"""Health and root endpoints (no DB required)."""


def test_index_returns_ok(client):
    r = client.get("/")
    assert r.status_code == 200
    data = r.get_json()
    assert data["status"] == "ok"
    assert "swagger_ui" in data


def test_health_returns_ok(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.get_json()["status"] == "ok"
