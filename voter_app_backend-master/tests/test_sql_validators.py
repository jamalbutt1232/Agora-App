"""Unit tests for SQL input validators."""
from logic.sql_validators import validate_city_ids_csv


def test_validate_city_ids_csv_empty():
    assert validate_city_ids_csv("") == ""
    assert validate_city_ids_csv("   ") == ""


def test_validate_city_ids_csv_single_and_list():
    assert validate_city_ids_csv("1") == "1"
    assert validate_city_ids_csv("1,2,3") == "1,2,3"


def test_validate_city_ids_csv_rejects_invalid():
    assert validate_city_ids_csv("1,2,") is None
    assert validate_city_ids_csv("1;2") is None
    assert validate_city_ids_csv("abc") is None
    assert validate_city_ids_csv("1,2a") is None
