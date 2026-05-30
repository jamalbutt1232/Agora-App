"""Survey result aggregates by geography (Milestone 3)."""
from __future__ import annotations

import os

from logic.survey_response_types import BINARY_NULLABLE, SCALE_TYPES, normalize_response_type

_HIDDEN = "hidden"
MIN_BUCKET_SIZE = max(1, int(os.environ.get("SURVEY_MIN_BUCKET_SIZE", "1")))


def _mask_bucket(bucket: dict | None, min_size: int = MIN_BUCKET_SIZE) -> dict | None:
    if bucket is None:
        return None
    count = int(bucket.get("response_count") or 0)
    if count < min_size:
        return {"hidden": True, "response_count": count}
    bucket["hidden"] = False
    return bucket


def _scale_row(row: dict | None) -> dict | None:
    if not row or not row.get("response_count"):
        return {
            "response_count": 0,
            "avg_rating": None,
            "count_1": 0,
            "count_2": 0,
            "count_3": 0,
            "count_4": 0,
            "count_5": 0,
        }
    return {
        "response_count": int(row["response_count"]),
        "avg_rating": float(row["avg_rating"]) if row.get("avg_rating") is not None else None,
        "count_1": int(row.get("count_1") or 0),
        "count_2": int(row.get("count_2") or 0),
        "count_3": int(row.get("count_3") or 0),
        "count_4": int(row.get("count_4") or 0),
        "count_5": int(row.get("count_5") or 0),
    }


def _binary_row(row: dict | None) -> dict | None:
    if not row:
        return {
            "response_count": 0,
            "count_yes": 0,
            "count_no": 0,
            "count_unknown": 0,
            "pct_yes": None,
            "pct_no": None,
        }
    yes = int(row.get("count_yes") or 0)
    no = int(row.get("count_no") or 0)
    denom = yes + no
    pct_yes = round(100.0 * yes / denom, 1) if denom else None
    pct_no = round(100.0 * no / denom, 1) if denom else None
    return {
        "response_count": yes + no + int(row.get("count_unknown") or 0),
        "count_yes": yes,
        "count_no": no,
        "count_unknown": int(row.get("count_unknown") or 0),
        "pct_yes": pct_yes,
        "pct_no": pct_no,
    }


def fetch_scale_aggregate(cursor, survey_id: int, extra_where: str = "", params: dict | None = None):
    p = {"sID": survey_id, **(params or {})}
    cursor.execute(
        f"""
        SELECT
            COUNT(sv.answer) AS response_count,
            ROUND(AVG(sv.answer), 2) AS avg_rating,
            SUM(CASE WHEN sv.answer = 1 THEN 1 ELSE 0 END) AS count_1,
            SUM(CASE WHEN sv.answer = 2 THEN 1 ELSE 0 END) AS count_2,
            SUM(CASE WHEN sv.answer = 3 THEN 1 ELSE 0 END) AS count_3,
            SUM(CASE WHEN sv.answer = 4 THEN 1 ELSE 0 END) AS count_4,
            SUM(CASE WHEN sv.answer = 5 THEN 1 ELSE 0 END) AS count_5
        FROM surveyVotes sv
        INNER JOIN users u ON u.userID = sv.userID
        WHERE sv.surveyID = %(sID)s
          AND sv.answer BETWEEN 1 AND 5
          {extra_where}
        """,
        p,
    )
    return _scale_row(cursor.fetchone())


def fetch_binary_aggregate(cursor, survey_id: int, extra_where: str = "", params: dict | None = None):
    p = {"sID": survey_id, **(params or {})}
    cursor.execute(
        f"""
        SELECT
            SUM(CASE WHEN sv.answer = 1 THEN 1 ELSE 0 END) AS count_yes,
            SUM(CASE WHEN sv.answer = 0 THEN 1 ELSE 0 END) AS count_no,
            SUM(CASE WHEN sv.answer IS NULL THEN 1 ELSE 0 END) AS count_unknown
        FROM surveyVotes sv
        INNER JOIN users u ON u.userID = sv.userID
        WHERE sv.surveyID = %(sID)s
          AND (sv.answer IN (0, 1) OR sv.answer IS NULL)
          {extra_where}
        """,
        p,
    )
    return _binary_row(cursor.fetchone())


def build_breakdown(
    cursor,
    survey_id: int,
    response_type: str,
    city_id: int | None,
    province_id: int | None,
    results_visible: bool,
) -> dict:
    rt = normalize_response_type(response_type)
    if not results_visible:
        return {
            "minBucketSize": MIN_BUCKET_SIZE,
            "national": {"hidden": True},
            "region": {"hidden": True},
            "municipality": {"hidden": True},
        }

    fetch = fetch_scale_aggregate if rt in SCALE_TYPES else fetch_binary_aggregate

    national = fetch(cursor, survey_id)
    region = None
    municipality = None

    if province_id:
        region_raw = fetch(
            cursor,
            survey_id,
            "AND u.provinceID = %(provinceID)s",
            {"provinceID": province_id},
        )
        region = {**region_raw, "provinceID": province_id}

    if city_id:
        muni_raw = fetch(
            cursor,
            survey_id,
            "AND u.cityID = %(cityID)s",
            {"cityID": city_id},
        )
        municipality = {**muni_raw, "cityID": city_id}

    return {
        "minBucketSize": MIN_BUCKET_SIZE,
        "national": _mask_bucket(national),
        "region": _mask_bucket(region),
        "municipality": _mask_bucket(municipality),
    }


def admin_survey_aggregate_sql() -> str:
    """Extra SELECT columns for admin list (scale + binary)."""
    return """
        scale.avg_rating,
        scale.count_1, scale.count_2, scale.count_3, scale.count_4, scale.count_5,
        bin.cnt_yes AS count_yes,
        bin.cnt_no AS count_no,
        bin.cnt_unknown AS count_unknown,
        bin.cnt_yes AS count_true,
        bin.cnt_no AS count_false
    """


def admin_survey_aggregate_joins() -> str:
    return """
        LEFT JOIN (
            SELECT surveyID,
                ROUND(AVG(answer), 2) AS avg_rating,
                SUM(CASE WHEN answer = 1 THEN 1 ELSE 0 END) AS count_1,
                SUM(CASE WHEN answer = 2 THEN 1 ELSE 0 END) AS count_2,
                SUM(CASE WHEN answer = 3 THEN 1 ELSE 0 END) AS count_3,
                SUM(CASE WHEN answer = 4 THEN 1 ELSE 0 END) AS count_4,
                SUM(CASE WHEN answer = 5 THEN 1 ELSE 0 END) AS count_5
            FROM surveyVotes
            WHERE answer BETWEEN 1 AND 5
            GROUP BY surveyID
        ) AS scale ON scale.surveyID = survey.surveyID
        LEFT JOIN (
            SELECT surveyID,
                SUM(CASE WHEN answer = 1 THEN 1 ELSE 0 END) AS cnt_yes,
                SUM(CASE WHEN answer = 0 THEN 1 ELSE 0 END) AS cnt_no,
                SUM(CASE WHEN answer IS NULL THEN 1 ELSE 0 END) AS cnt_unknown
            FROM surveyVotes
            WHERE answer IN (0, 1) OR answer IS NULL
            GROUP BY surveyID
        ) AS bin ON bin.surveyID = survey.surveyID
    """
