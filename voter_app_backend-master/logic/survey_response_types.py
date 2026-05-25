"""Survey response types and validation (Milestone 3)."""
from __future__ import annotations

SATISFACTION_5 = "SATISFACTION_5"
LIKERT_5 = "LIKERT_5"
BINARY_NULLABLE = "BINARY_NULLABLE"

SCALE_TYPES = frozenset({SATISFACTION_5, LIKERT_5})
ALL_RESPONSE_TYPES = frozenset({SATISFACTION_5, LIKERT_5, BINARY_NULLABLE})


def normalize_response_type(raw: str | None) -> str:
    rt = (raw or BINARY_NULLABLE).strip().upper()
    if rt not in ALL_RESPONSE_TYPES:
        return BINARY_NULLABLE
    return rt


def parse_answer_from_payload(
    response_type: str,
    payload: dict,
) -> tuple[int | None, str | None]:
    """
    Parse citizen vote payload into DB answer (TINYINT NULL).
    Returns (answer, error_message).
    """
    rt = normalize_response_type(response_type)

    if rt in SCALE_TYPES:
        raw = payload.get("rating")
        if raw is None or str(raw).strip() == "":
            return None, "rating required (1-5)"
        try:
            rating = int(raw)
        except (TypeError, ValueError):
            return None, "invalid rating"
        if rating < 1 or rating > 5:
            return None, "invalid rating (must be 1-5)"
        return rating, None

    # BINARY_NULLABLE — legacy field name `vote`
    raw = payload.get("vote")
    if raw is None or str(raw).strip() == "":
        # Don't know / no selection at submit
        return None, None
    try:
        vote = int(raw)
    except (TypeError, ValueError):
        return None, "invalid vote (must be 0 or 1)"
    if vote not in (0, 1):
        return None, "invalid vote (must be 0 or 1)"
    return vote, None


def validate_answer_for_type(response_type: str, answer: int | None) -> str | None:
    """Return error string if answer invalid for type, else None."""
    rt = normalize_response_type(response_type)
    if rt in SCALE_TYPES:
        if answer is None:
            return "rating required (1-5)"
        if answer < 1 or answer > 5:
            return "invalid rating (must be 1-5)"
        return None
    if answer is not None and answer not in (0, 1):
        return "invalid vote (must be 0, 1, or omit for don't know)"
    return None
