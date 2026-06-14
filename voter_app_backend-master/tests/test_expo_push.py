"""Unit tests for Expo push helper."""
from logic.expo_push import is_valid_expo_push_token, _invalid_tokens_from_response


def test_valid_expo_token():
    assert is_valid_expo_push_token("ExponentPushToken[abc123-DEF_456]")
    assert is_valid_expo_push_token("ExpoPushToken[xyz]")


def test_invalid_expo_token():
    assert not is_valid_expo_push_token("")
    assert not is_valid_expo_push_token("not-a-token")
    assert not is_valid_expo_push_token("ExponentPushToken[]")


def test_invalid_tokens_from_expo_response():
    payload = {
        "data": [
            {"status": "ok", "id": "1"},
            {"status": "error", "details": {"error": "DeviceNotRegistered"}},
        ]
    }
    tokens = ["ExponentPushToken[aaa]", "ExponentPushToken[bbb]"]
    invalid = _invalid_tokens_from_response(payload, tokens)
    assert invalid == ["ExponentPushToken[bbb]"]
