from logic.email_normalize import normalize_email


def test_normalize_email_trims_and_lowercases():
    assert normalize_email("  User@Example.COM  ") == "user@example.com"


def test_normalize_email_handles_empty():
    assert normalize_email(None) == ""
    assert normalize_email("") == ""
