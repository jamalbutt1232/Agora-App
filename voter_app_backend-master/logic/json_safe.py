"""Convert MySQL row values to JSON-serializable Python types."""
from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal


def json_safe_value(value):
    if value is None:
        return None
    if isinstance(value, Decimal):
        if value % 1 == 0:
            return int(value)
        return float(value)
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, bytes):
        return value.decode("utf-8", errors="replace")
    return value


def json_safe_row(row: dict) -> dict:
    return {key: json_safe_value(val) for key, val in row.items()}


def json_safe_data(obj):
    if isinstance(obj, dict):
        return {key: json_safe_data(val) for key, val in obj.items()}
    if isinstance(obj, list):
        return [json_safe_data(item) for item in obj]
    return json_safe_value(obj)
