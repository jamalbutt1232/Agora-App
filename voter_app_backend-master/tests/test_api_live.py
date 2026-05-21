"""Live HTTP tests against a running Flask server (optional)."""
import os

import pytest
import requests

API_BASE = os.environ.get("API_BASE_URL", "http://127.0.0.1:5000").rstrip("/")


def _server_up() -> bool:
    try:
        r = requests.get(f"{API_BASE}/health", timeout=2)
        return r.status_code == 200
    except Exception:
        return False


@pytest.fixture(scope="module")
def live_server():
    if not _server_up():
        pytest.skip(f"Flask not running at {API_BASE} — start with: python main.py")
    return API_BASE


@pytest.mark.live
def test_live_health(live_server):
    r = requests.get(f"{live_server}/health", timeout=5)
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


@pytest.mark.live
def test_live_provinces(live_server):
    r = requests.post(
        f"{live_server}/auth/provinces",
        data={},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        timeout=10,
    )
    assert r.status_code == 200
    assert isinstance(r.json(), list)
