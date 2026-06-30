"""Normalize email addresses for authentication lookups (no DB mutation)."""


def normalize_email(value) -> str:
    return str(value or "").strip().lower()
