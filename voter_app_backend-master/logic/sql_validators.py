"""Shared validation for SQL-related request fields."""
import re

# Comma-separated positive integers (e.g. "1,2,3") for FIND_IN_SET stored procedures.
_CITY_IDS_CSV = re.compile(r"^\d+(,\d+)*$")


def validate_city_ids_csv(raw: str) -> str | None:
    """
    Return normalized CSV if valid, else None.
    Empty string is allowed when filterCity is off (caller may skip city filter).
    """
    s = (raw or "").strip()
    if not s:
        return ""
    if not _CITY_IDS_CSV.fullmatch(s):
        return None
    return s
