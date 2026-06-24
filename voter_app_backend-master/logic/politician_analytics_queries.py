"""Aggregate-only Premium analytics queries for verified politicians (Week 6)."""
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


def _vote_answer_label(answer: Any) -> str:
    if answer is None:
        return "unknown"
    if isinstance(answer, bytes):
        return "yes" if answer in (b"\x01", b"\x01\x00") else "no"
    return "yes" if int(answer) == 1 else "no"


def fetch_age_breakdown(cursor, figure_id: int) -> list[dict[str, Any]]:
    cursor.execute(
        f"""
        SELECT
            {_AGE_CASE} AS ageGroup,
            pfv.answer,
            COUNT(*) AS voteCount
        FROM publicFigureVotes pfv
        INNER JOIN users u ON u.userID = pfv.userID
        WHERE pfv.figureID = %(fid)s
        {VOTER_ELIGIBILITY_SQL}
        GROUP BY ageGroup, pfv.answer
        ORDER BY ageGroup, pfv.answer
        """,
        {"fid": int(figure_id)},
    )
    rows = cursor.fetchall() or []
    buckets: dict[str, dict[str, int]] = {}
    for row in rows:
        group = row.get("ageGroup") or "unknown"
        label = _vote_answer_label(row.get("answer"))
        buckets.setdefault(group, {"ageGroup": group, "yes": 0, "no": 0, "voteCount": 0})
        count = int(row.get("voteCount") or 0)
        buckets[group][label] = buckets[group].get(label, 0) + count
        buckets[group]["voteCount"] += count
    return mask_buckets(list(buckets.values()))


def fetch_gender_breakdown(cursor, figure_id: int) -> list[dict[str, Any]]:
    cursor.execute(
        f"""
        SELECT
            COALESCE(NULLIF(TRIM(u.gender), ''), 'unknown') AS gender,
            pfv.answer,
            COUNT(*) AS voteCount
        FROM publicFigureVotes pfv
        INNER JOIN users u ON u.userID = pfv.userID
        WHERE pfv.figureID = %(fid)s
        {VOTER_ELIGIBILITY_SQL}
        GROUP BY gender, pfv.answer
        ORDER BY gender, pfv.answer
        """,
        {"fid": int(figure_id)},
    )
    rows = cursor.fetchall() or []
    buckets: dict[str, dict[str, Any]] = {}
    for row in rows:
        gender = row.get("gender") or "unknown"
        label = _vote_answer_label(row.get("answer"))
        buckets.setdefault(gender, {"gender": gender, "yes": 0, "no": 0, "voteCount": 0})
        count = int(row.get("voteCount") or 0)
        buckets[gender][label] = buckets[gender].get(label, 0) + count
        buckets[gender]["voteCount"] += count
    return mask_buckets(list(buckets.values()))


def fetch_territory_breakdown(cursor, figure_id: int, level: str = "province") -> list[dict[str, Any]]:
    level = (level or "province").lower()

    if level == "national":
        cursor.execute(
            f"""
            SELECT pfv.answer, COUNT(*) AS voteCount
            FROM publicFigureVotes pfv
            INNER JOIN users u ON u.userID = pfv.userID
            WHERE pfv.figureID = %(fid)s
            {VOTER_ELIGIBILITY_SQL}
            GROUP BY pfv.answer
            """,
            {"fid": int(figure_id)},
        )
        rows = cursor.fetchall() or []
        bucket = {"territoryId": "IT", "territoryName": "Italy", "yes": 0, "no": 0, "voteCount": 0, "level": "national"}
        for row in rows:
            label = _vote_answer_label(row.get("answer"))
            count = int(row.get("voteCount") or 0)
            bucket[label] = bucket.get(label, 0) + count
            bucket["voteCount"] += count
        return mask_buckets([bucket])

    if level == "municipality":
        cursor.execute(
            f"""
            SELECT
                c.cityID AS cityId,
                c.cityName AS cityName,
                pfv.answer,
                COUNT(*) AS voteCount
            FROM publicFigureVotes pfv
            INNER JOIN users u ON u.userID = pfv.userID
            INNER JOIN city c ON c.cityID = u.cityID
            WHERE pfv.figureID = %(fid)s
            {VOTER_ELIGIBILITY_SQL}
            GROUP BY c.cityID, c.cityName, pfv.answer
            ORDER BY voteCount DESC
            """,
            {"fid": int(figure_id)},
        )
        id_key, name_key = "cityId", "cityName"
    else:
        level = "province"
        cursor.execute(
            f"""
            SELECT
                p.provinceID AS provinceId,
                p.provinceName AS provinceName,
                pfv.answer,
                COUNT(*) AS voteCount
            FROM publicFigureVotes pfv
            INNER JOIN users u ON u.userID = pfv.userID
            INNER JOIN province p ON p.provinceID = u.provinceID
            WHERE pfv.figureID = %(fid)s
            {VOTER_ELIGIBILITY_SQL}
            GROUP BY p.provinceID, p.provinceName, pfv.answer
            ORDER BY voteCount DESC
            """,
            {"fid": int(figure_id)},
        )
        id_key, name_key = "provinceId", "provinceName"

    rows = cursor.fetchall() or []
    buckets: dict[str, dict[str, Any]] = {}
    for row in rows:
        key = str(row.get(id_key))
        name = row.get(name_key) or key
        label = _vote_answer_label(row.get("answer"))
        buckets.setdefault(
            key,
            {id_key: row.get(id_key), name_key: name, "yes": 0, "no": 0, "voteCount": 0, "level": level},
        )
        count = int(row.get("voteCount") or 0)
        buckets[key][label] = buckets[key].get(label, 0) + count
        buckets[key]["voteCount"] += count
    return mask_buckets(list(buckets.values()))


def fetch_map_analytics(
    cursor,
    figure_id: int,
    *,
    level: str = "national",
    parent_id: int | None = None,
) -> dict[str, Any]:
    """Geographic drill-down: national → province → municipality."""
    level = (level or "national").lower()
    if level == "national":
        regions = fetch_territory_breakdown(cursor, figure_id, "province")
        return {
            "level": "national",
            "parentId": None,
            "minBucketSize": MIN_BUCKET_SIZE,
            "regions": regions,
        }
    if level == "province":
        cursor.execute(
            f"""
            SELECT
                c.cityID AS cityId,
                c.cityName AS cityName,
                pfv.answer,
                COUNT(*) AS voteCount
            FROM publicFigureVotes pfv
            INNER JOIN users u ON u.userID = pfv.userID
            INNER JOIN city c ON c.cityID = u.cityID
            WHERE pfv.figureID = %(fid)s
              AND u.provinceID = %(pid)s
            {VOTER_ELIGIBILITY_SQL}
            GROUP BY c.cityID, c.cityName, pfv.answer
            ORDER BY voteCount DESC
            """,
            {"fid": int(figure_id), "pid": int(parent_id or 0)},
        )
        rows = cursor.fetchall() or []
        buckets: dict[str, dict[str, Any]] = {}
        for row in rows:
            key = str(row.get("cityId"))
            label = _vote_answer_label(row.get("answer"))
            buckets.setdefault(
                key,
                {
                    "cityId": int(row.get("cityId") or 0),
                    "cityName": row.get("cityName") or key,
                    "yes": 0,
                    "no": 0,
                    "voteCount": 0,
                    "level": "municipality",
                },
            )
            count = int(row.get("voteCount") or 0)
            buckets[key][label] = buckets[key].get(label, 0) + count
            buckets[key]["voteCount"] += count
        return {
            "level": "province",
            "parentId": parent_id,
            "minBucketSize": MIN_BUCKET_SIZE,
            "municipalities": mask_buckets(list(buckets.values())),
        }
    return {"level": level, "error": "unsupported level", "regions": []}


def fetch_trends(cursor, figure_id: int, period: str = "weekly") -> list[dict[str, Any]]:
    period = (period or "weekly").lower()
    if period == "monthly":
        bucket_expr = "DATE_FORMAT(vh.recordDate, '%Y-%m')"
    else:
        bucket_expr = "DATE_FORMAT(vh.recordDate, '%x-W%v')"

    cursor.execute(
        f"""
        SELECT
            {bucket_expr} AS periodLabel,
            vh.answer,
            SUM(vh.frequency) AS voteCount
        FROM voteHistory vh
        WHERE vh.figureID = %(fid)s
        GROUP BY periodLabel, vh.answer
        ORDER BY periodLabel ASC
        """,
        {"fid": int(figure_id)},
    )
    rows = cursor.fetchall() or []
    buckets: dict[str, dict[str, Any]] = {}
    for row in rows:
        label = row.get("periodLabel") or ""
        vote_label = _vote_answer_label(row.get("answer"))
        buckets.setdefault(label, {"period": label, "yes": 0, "no": 0, "voteCount": 0})
        count = int(row.get("voteCount") or 0)
        buckets[label][vote_label] = buckets[label].get(vote_label, 0) + count
        buckets[label]["voteCount"] += count
    return list(buckets.values())


def fetch_figure_vote_summary(cursor, figure_id: int) -> dict[str, Any]:
    cursor.execute(
        f"""
        SELECT
            COUNT(*) AS totalResponses,
            COUNT(DISTINCT pfv.userID) AS uniqueVoters,
            SUM(CASE WHEN pfv.answer = 1 THEN 1 ELSE 0 END) AS yesVotes,
            SUM(CASE WHEN pfv.answer = 0 THEN 1 ELSE 0 END) AS noVotes,
            ROUND(AVG(NULLIF(u.age, 0)), 1) AS avgAge
        FROM publicFigureVotes pfv
        INNER JOIN users u ON u.userID = pfv.userID
        WHERE pfv.figureID = %(fid)s
        {VOTER_ELIGIBILITY_SQL}
        """,
        {"fid": int(figure_id)},
    )
    row = cursor.fetchone() or {}
    return {
        "source": "votes",
        "totalResponses": int(row.get("totalResponses") or 0),
        "uniqueVoters": int(row.get("uniqueVoters") or 0),
        "yesVotes": int(row.get("yesVotes") or 0),
        "noVotes": int(row.get("noVotes") or 0),
        "avgAge": float(row["avgAge"]) if row.get("avgAge") is not None else None,
        "minBucketSize": MIN_BUCKET_SIZE,
        "privacyNote": "Individual voter names, emails, and passwords are never shown.",
    }


def build_analytics_bundle(cursor, figure_id: int) -> dict[str, Any]:
    return {
        "figureId": int(figure_id),
        "minBucketSize": MIN_BUCKET_SIZE,
        "age": fetch_age_breakdown(cursor, figure_id),
        "gender": fetch_gender_breakdown(cursor, figure_id),
        "territory": fetch_territory_breakdown(cursor, figure_id, "province"),
        "trends": {
            "weekly": fetch_trends(cursor, figure_id, "weekly"),
            "monthly": fetch_trends(cursor, figure_id, "monthly"),
        },
        "map": fetch_map_analytics(cursor, figure_id, level="national"),
    }
