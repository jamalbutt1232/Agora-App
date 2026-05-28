"""Unit tests for Milestone 3 survey response validation."""
import pytest

from logic.survey_response_types import (
    BINARY_NULLABLE,
    LIKERT_5,
    SATISFACTION_5,
    parse_answer_from_payload,
    validate_answer_for_type,
)


@pytest.mark.parametrize(
    "rating,expected",
    [(1, 1), (5, 5), ("3", 3)],
)
def test_parse_satisfaction_rating(rating, expected):
    ans, err = parse_answer_from_payload(SATISFACTION_5, {"rating": rating})
    assert err is None
    assert ans == expected


@pytest.mark.parametrize("payload", [{}, {"rating": ""}, {"rating": "6"}, {"rating": "-1"}])
def test_parse_satisfaction_invalid(payload):
    ans, err = parse_answer_from_payload(SATISFACTION_5, payload)
    assert ans is None
    assert err


def test_parse_binary_yes_no():
    assert parse_answer_from_payload(BINARY_NULLABLE, {"vote": "1"}) == (1, None)
    assert parse_answer_from_payload(BINARY_NULLABLE, {"vote": "0"}) == (0, None)


def test_parse_binary_dont_know():
    ans, err = parse_answer_from_payload(BINARY_NULLABLE, {})
    assert ans is None and err is None


def test_parse_binary_invalid():
    ans, err = parse_answer_from_payload(BINARY_NULLABLE, {"vote": "2"})
    assert ans is None
    assert err


def test_likert_same_range_as_satisfaction():
    ans, err = parse_answer_from_payload(LIKERT_5, {"rating": 4})
    assert err is None
    assert ans == 4


def test_validate_scale_requires_value():
    assert validate_answer_for_type(SATISFACTION_5, None) is not None
