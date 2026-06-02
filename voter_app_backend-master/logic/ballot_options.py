"""Seed default answer options for a ballot (Schema V2)."""


def seed_ballot_options(cursor, ballot_id: int, response_type: str, ballot_kind: str) -> None:
    rt = (response_type or "BINARY_NULLABLE").upper()
    kind = (ballot_kind or "SURVEY").upper()

    if kind == "CONSULTATION" or rt == "BINARY_NULLABLE":
        cursor.executemany(
            """
            INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
            VALUES (%(bid)s, %(ord)s, %(val)s, %(lbl)s)
            """,
            [
                {"bid": ballot_id, "ord": 0, "val": 0, "lbl": "No"},
                {"bid": ballot_id, "ord": 1, "val": 1, "lbl": "Yes"},
            ],
        )
    elif rt in ("SATISFACTION_5", "LIKERT_5"):
        cursor.executemany(
            """
            INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
            VALUES (%(bid)s, %(ord)s, %(val)s, %(lbl)s)
            """,
            [
                {"bid": ballot_id, "ord": n, "val": n, "lbl": str(n)}
                for n in range(1, 6)
            ],
        )
