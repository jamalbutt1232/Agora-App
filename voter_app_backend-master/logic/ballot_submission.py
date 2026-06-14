"""Shared ballot submission helpers — pending editorial review."""
from __future__ import annotations

def submit_consultation_for_review(
    cursor,
    *,
    city_ids: list[int],
    q_text: str,
    end_date: str,
    results_public: int,
    srbv: int,
    details: str,
    politician_id: int | None = None,
) -> int:
    """Create a consultation ballot in pending_review. Returns ballotID."""
    params = {
        "title": q_text,
        "endDate": end_date,
        "resultsPublic": results_public,
        "srbv": srbv,
        "details": details,
        "pid": politician_id,
    }
    try:
        cursor.execute(
            """
            INSERT INTO ballot (
                ballotKind, titleText, responseType, picture, endDate,
                resultsPublic, seeResultsBeforeVoting, isActive, details,
                editorialStatus, submittedByPoliticianID
            )
            VALUES (
                'CONSULTATION', %(title)s, 'BINARY_NULLABLE', NULL, %(endDate)s,
                %(resultsPublic)s, %(srbv)s, 0, %(details)s,
                'pending_review', %(pid)s
            )
            """,
            params,
        )
    except Exception:
        cursor.execute(
            """
            INSERT INTO ballot (
                ballotKind, titleText, responseType, picture, endDate,
                resultsPublic, seeResultsBeforeVoting, isActive, details
            )
            VALUES (
                'CONSULTATION', %(title)s, 'BINARY_NULLABLE', NULL, %(endDate)s,
                %(resultsPublic)s, %(srbv)s, 0, %(details)s
            )
            """,
            params,
        )
    ballot_id = int(cursor.lastrowid or 0)
    if not ballot_id:
        raise ValueError("consultation insert failed")

    cursor.execute(
        """
        INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
        VALUES (%(id)s, 0, 0, 'No'), (%(id)s, 1, 1, 'Yes')
        """,
        {"id": ballot_id},
    )

    try:
        cursor.execute(
            """
            INSERT INTO consultationStatusHistory (ballotID, status, note)
            VALUES (%(id)s, 'pending_review', 'Submitted for editorial review')
            """,
            {"id": ballot_id},
        )
    except Exception:
        pass

    if city_ids:
        cursor.executemany(
            "INSERT INTO ballotLocation (ballotID, cityID) VALUES (%s, %s)",
            [(ballot_id, int(cid)) for cid in city_ids],
        )
    return ballot_id


def submit_survey_for_review(
    cursor,
    *,
    s_text: str,
    question_text: str,
    end_date: str,
    results_public: int,
    srbv: int,
    details: str,
    response_type: str,
    topic_id: int | None,
    politician_id: int | None = None,
    seed_options_fn,
) -> int:
    """Create a survey/poll ballot in pending_review. Returns ballotID."""
    params = {
        "sText": s_text,
        "questionText": question_text,
        "topicID": topic_id,
        "responseType": response_type,
        "endDate": end_date,
        "resultsPublic": results_public,
        "seeResultsBeforeVoting": srbv,
        "details": details,
        "pid": politician_id,
    }
    try:
        cursor.execute(
            """
            INSERT INTO ballot (
                ballotKind, subtitleText, titleText, topicID, responseType,
                endDate, resultsPublic, seeResultsBeforeVoting, isActive, details,
                editorialStatus, submittedByPoliticianID
            )
            VALUES (
                'SURVEY', %(sText)s, %(questionText)s, %(topicID)s, %(responseType)s,
                %(endDate)s, %(resultsPublic)s, %(seeResultsBeforeVoting)s, 0, %(details)s,
                'pending_review', %(pid)s
            )
            """,
            params,
        )
    except Exception:
        cursor.execute(
            """
            INSERT INTO ballot (
                ballotKind, subtitleText, titleText, topicID, responseType,
                endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
            )
            VALUES (
                'SURVEY', %(sText)s, %(questionText)s, %(topicID)s, %(responseType)s,
                %(endDate)s, %(resultsPublic)s, %(seeResultsBeforeVoting)s, 0, %(details)s
            )
            """,
            params,
        )
    ballot_id = int(cursor.lastrowid or 0)
    if not ballot_id:
        raise ValueError("survey insert failed")

    seed_options_fn(cursor, ballot_id, response_type, "SURVEY")

    try:
        cursor.execute(
            """
            INSERT INTO consultationStatusHistory (ballotID, status, note)
            VALUES (%(id)s, 'pending_review', 'Poll submitted for editorial review')
            """,
            {"id": ballot_id},
        )
    except Exception:
        pass

    return ballot_id
