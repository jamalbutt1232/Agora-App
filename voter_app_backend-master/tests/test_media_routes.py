"""Smoke tests for /media/presigned-upload and /media/object/."""
from tests.conftest import json_post


def test_presigned_upload_requires_auth(client):
    r = json_post(
        client,
        "/media/presigned-upload",
        {"fileName": "a.jpg", "fileType": "image/jpeg", "folder": "profiles"},
    )
    assert r.status_code == 403


def test_presigned_upload_validates_file_type(client, auth_token):
    r = json_post(
        client,
        "/media/presigned-upload",
        {"fileName": "a.gif", "fileType": "image/gif", "folder": "profiles"},
        token=auth_token,
    )
    assert r.status_code == 400
    body = r.get_json()
    assert body.get("error")


def test_presigned_upload_route_registered(app):
    rules = {rule.rule for rule in app.url_map.iter_rules()}
    assert "/media/presigned-upload" in rules
    assert any("media/object" in r for r in rules)


def test_media_object_rejects_invalid_key(client):
    r = client.get("/media/object/../etc/passwd")
    assert r.status_code in (400, 404)
