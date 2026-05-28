from decimal import Decimal

from logic.json_safe import json_safe_data, json_safe_row


def test_decimal_sum_to_int():
    row = json_safe_row({"count_yes": Decimal("3"), "avg_rating": Decimal("4.25")})
    assert row["count_yes"] == 3
    assert row["avg_rating"] == 4.25


def test_nested_breakdown():
    payload = json_safe_data(
        {"national": {"count_1": Decimal("10"), "avg_rating": Decimal("3.50")}}
    )
    assert payload["national"]["count_1"] == 10
    assert payload["national"]["avg_rating"] == 3.5
