"""Premium analytics for politician-submitted consultations and polls (ballotVote)."""
from __future__ import annotations

from typing import Any

from logic.premium_anonymity import MIN_BUCKET_SIZE, VOTER_ELIGIBILITY_SQL, mask_buckets

_AGE_CASE = """
    CASE
        WHEN u.age BETWEEN 18 AND 24 THEN '18-24'
        WHEN u.age BETWEEN 25 AND 34 THEN '25-34'
        WHEN u.age BETWEEN 35 AND 44 THEN '35-44'
        WHEN u.age BETWEEN 45 AND 54 THEN '45-54'
        WHEN u.age BETWEEN 55 AND 64 THEN '55-64'
        WHEN u.age >= 65 THEN '65+'
        ELSE 'unknown'
    END
"""


def ballot_kind_for_source(source: str) -> str:
    normalized = (source or "").strip().lower()
    if normalized == "consultation":
        return "CONSULTATION"
    if normalized in ("poll", "survey"):
        return "SURVEY"
    raise ValueError("invalid ballot source")


def _response_label(option_value: Any, *, kind: str) -> str:
    if option_value is None:
        return "abstain"
    try:
        v = int(option_value)
    except (TypeError, ValueError):
        return "unknown"
    if kind == "CONSULTATION":
        return "yes" if v == 1 else "no"
    if v in (0, 1):
        return "yes" if v == 1 else "no"
    if 1 <= v <= 5:
        return f"rating_{v}"
    return "unknown"


def fetch_politician_ballots(
    cursor,
    politician_id: int,
    *,
    kind: str,
) -> list[dict[str, Any]]:
    ballot_kind = ballot_kind_for_source(kind)
    cursor.execute(
        """
        SELECT
            b.ballotID AS ballotId,
            b.titleText AS title,
            b.endDate,
            b.editorialStatus AS status,
            (
                SELECT COUNT(*)
                FROM ballotVote bv
                WHERE bv.ballotID = b.ballotID
            ) AS responseCount
        FROM ballot b
        WHERE b.submittedByPoliticianID = %(pid)s
          AND b.ballotKind = %(kind)s
        ORDER BY b.ballotID DESC
        """,
        {"pid": int(politician_id), "kind": ballot_kind},
    )
    rows = cursor.fetchall() or []
    out: list[dict[str, Any]] = []
    for row in rows:
        end = row.get("endDate")
        out.append(
            {
                "ballotId": int(row.get("ballotId") or 0),
                "title": row.get("title") or "",
                "endDate": end.isoformat() if hasattr(end, "isoformat") else end,
                "status": row.get("status"),
                "responseCount": int(row.get("responseCount") or 0),
            }
        )
    return out


def _ballot_vote_from(
    politician_id: int,
    ballot_kind: str,
    ballot_id: int | None,
    *,
    extra_joins: str = "",
) -> tuple[str, dict[str, Any]]:
    params: dict[str, Any] = {
        "pid": int(politician_id),
        "kind": ballot_kind,
    }
    ballot_sql = ""
    if ballot_id is not None:
        ballot_sql = " AND b.ballotID = %(bid)s "
        params["bid"] = int(ballot_id)
    sql = f"""
        FROM ballotVote bv
        INNER JOIN ballot b ON b.ballotID = bv.ballotID
        INNER JOIN users u ON u.userID = bv.userID
        {extra_joins}
        WHERE b.submittedByPoliticianID = %(pid)s
          AND b.ballotKind = %(kind)s
          {ballot_sql}
        {VOTER_ELIGIBILITY_SQL}
    """
    return sql, params


def fetch_ballot_age_breakdown(
    cursor,
    politician_id: int,
    *,
    source: str,
    ballot_id: int | None = None,
) -> list[dict[str, Any]]:
    ballot_kind = ballot_kind_for_source(source)
    where_sql, params = _ballot_vote_from(politician_id, ballot_kind, ballot_id)
    cursor.execute(
        f"""
        SELECT
            {_AGE_CASE} AS ageGroup,
            bv.optionValue,
            COUNT(*) AS voteCount
        {where_sql}
        GROUP BY ageGroup, bv.optionValue
        ORDER BY ageGroup, bv.optionValue
        """,
        params,
    )
    rows = cursor.fetchall() or []
    buckets: dict[str, dict[str, Any]] = {}
    for row in rows:
        group = row.get("ageGroup") or "unknown"
        label = _response_label(row.get("optionValue"), kind=ballot_kind)
        buckets.setdefault(
            group,
            {"ageGroup": group, "yes": 0, "no": 0, "abstain": 0, "voteCount": 0},
        )
        count = int(row.get("voteCount") or 0)
        buckets[group][label] = buckets[group].get(label, 0) + count
        buckets[group]["voteCount"] += count
    return mask_buckets(list(buckets.values()))


def fetch_ballot_gender_breakdown(
    cursor,
    politician_id: int,
    *,
    source: str,
    ballot_id: int | None = None,
) -> list[dict[str, Any]]:
    ballot_kind = ballot_kind_for_source(source)
    where_sql, params = _ballot_vote_from(politician_id, ballot_kind, ballot_id)
    cursor.execute(
        f"""
        SELECT
            COALESCE(NULLIF(TRIM(u.gender), ''), 'unknown') AS gender,
            bv.optionValue,
            COUNT(*) AS voteCount
        {where_sql}
        GROUP BY gender, bv.optionValue
        ORDER BY gender, bv.optionValue
        """,
        params,
    )
    rows = cursor.fetchall() or []
    buckets: dict[str, dict[str, Any]] = {}
    for row in rows:
        gender = row.get("gender") or "unknown"
        label = _response_label(row.get("optionValue"), kind=ballot_kind)
        buckets.setdefault(
            gender,
            {"gender": gender, "yes": 0, "no": 0, "abstain": 0, "voteCount": 0},
        )
        count = int(row.get("voteCount") or 0)
        buckets[gender][label] = buckets[gender].get(label, 0) + count
        buckets[gender]["voteCount"] += count
    return mask_buckets(list(buckets.values()))


def fetch_ballot_territory_breakdown(
    cursor,
    politician_id: int,
    *,
    source: str,
    ballot_id: int | None = None,
    level: str = "province",
) -> list[dict[str, Any]]:
    ballot_kind = ballot_kind_for_source(source)
    from_sql, params = _ballot_vote_from(politician_id, ballot_kind, ballot_id)
    level = (level or "province").lower()

    if level == "municipality":
        from_sql, params = _ballot_vote_from(
            politician_id,
            ballot_kind,
            ballot_id,
            extra_joins="INNER JOIN city c ON c.cityID = u.cityID",
        )
        cursor.execute(
            f"""
            SELECT
                c.cityID AS cityId,
                c.cityName AS cityName,
                bv.optionValue,
                COUNT(*) AS voteCount
            {from_sql}
            GROUP BY c.cityID, c.cityName, bv.optionValue
            ORDER BY voteCount DESC
            """,
            params,
        )
        id_key, name_key = "cityId", "cityName"
    else:
        level = "province"
        from_sql, params = _ballot_vote_from(
            politician_id,
            ballot_kind,
            ballot_id,
            extra_joins="INNER JOIN province p ON p.provinceID = u.provinceID",
        )
        cursor.execute(
            f"""
            SELECT
                p.provinceID AS provinceId,
                p.provinceName AS provinceName,
                bv.optionValue,
                COUNT(*) AS voteCount
            {from_sql}
            GROUP BY p.provinceID, p.provinceName, bv.optionValue
            ORDER BY voteCount DESC
            """,
            params,
        )
        id_key, name_key = "provinceId", "provinceName"

    rows = cursor.fetchall() or []
    buckets: dict[str, dict[str, Any]] = {}
    for row in rows:
        key = str(row.get(id_key))
        name = row.get(name_key) or key
        label = _response_label(row.get("optionValue"), kind=ballot_kind)
        buckets.setdefault(
            key,
            {
                id_key: row.get(id_key),
                name_key: name,
                "yes": 0,
                "no": 0,
                "abstain": 0,
                "voteCount": 0,
                "level": level,
            },
        )
        count = int(row.get("voteCount") or 0)
        buckets[key][label] = buckets[key].get(label, 0) + count
        buckets[key]["voteCount"] += count
    return mask_buckets(list(buckets.values()))


def fetch_ballot_trends(
    cursor,
    politician_id: int,
    *,
    source: str,
    ballot_id: int | None = None,
    period: str = "weekly",
) -> list[dict[str, Any]]:
    ballot_kind = ballot_kind_for_source(source)
    where_sql, params = _ballot_vote_from(politician_id, ballot_kind, ballot_id)
    period = (period or "weekly").lower()
    bucket_expr = (
        "DATE_FORMAT(bv.voteTime, '%Y-%m')"
        if period == "monthly"
        else "DATE_FORMAT(bv.voteTime, '%x-W%v')"
    )
    cursor.execute(
        f"""
        SELECT
            {bucket_expr} AS periodLabel,
            bv.optionValue,
            COUNT(*) AS voteCount
        {where_sql}
        GROUP BY periodLabel, bv.optionValue
        ORDER BY periodLabel ASC
        """,
        params,
    )
    rows = cursor.fetchall() or []
    buckets: dict[str, dict[str, Any]] = {}
    for row in rows:
        label = row.get("periodLabel") or ""
        resp = _response_label(row.get("optionValue"), kind=ballot_kind)
        buckets.setdefault(
            label,
            {"period": label, "yes": 0, "no": 0, "abstain": 0, "voteCount": 0},
        )
        count = int(row.get("voteCount") or 0)
        buckets[label][resp] = buckets[label].get(resp, 0) + count
        buckets[label]["voteCount"] += count
    return list(buckets.values())


def fetch_poll_rating_distribution(
    cursor,
    politician_id: int,
    *,
    ballot_id: int | None = None,
) -> list[dict[str, Any]]:
    from_sql, params = _ballot_vote_from(politician_id, "SURVEY", ballot_id)
    cursor.execute(
        f"""
        SELECT bv.optionValue, COUNT(*) AS voteCount
        {where_sql}
          AND bv.optionValue BETWEEN 1 AND 5
        GROUP BY bv.optionValue
        ORDER BY bv.optionValue
        """,
        params,
    )
    rows = cursor.fetchall() or []
    counts = {i: 0 for i in range(1, 6)}
    for row in rows:
        try:
            rating = int(row.get("optionValue") or 0)
        except (TypeError, ValueError):
            continue
        if 1 <= rating <= 5:
            counts[rating] = int(row.get("voteCount") or 0)
    buckets = [
        {"rating": r, "voteCount": counts[r], "label": str(r)}
        for r in range(1, 6)
    ]
    return mask_buckets(buckets)


def fetch_ballot_summary(
    cursor,
    politician_id: int,
    *,
    source: str,
    ballot_id: int | None = None,
) -> dict[str, Any]:
    ballot_kind = ballot_kind_for_source(source)
    where_sql, params = _ballot_vote_from(politician_id, ballot_kind, ballot_id)
    cursor.execute(
        f"""
        SELECT
            COUNT(*) AS totalResponses,
            COUNT(DISTINCT bv.userID) AS uniqueVoters,
            ROUND(AVG(NULLIF(u.age, 0)), 1) AS avgAge
        {where_sql}
        """,
        params,
    )
    row = cursor.fetchone() or {}
    return {
        "source": source,
        "ballotId": ballot_id,
        "minBucketSize": MIN_BUCKET_SIZE,
        "totalResponses": int(row.get("totalResponses") or 0),
        "uniqueVoters": int(row.get("uniqueVoters") or 0),
        "avgAge": float(row["avgAge"]) if row.get("avgAge") is not None else None,
        "privacyNote": "Individual voter names, emails, and passwords are never shown.",
    }
