"""Citizen user API — surveys (Milestone 3: multi response types)."""
from flask_restful import Resource

from logic.db import DB
from logic.json_safe import json_safe_data, json_safe_row
from logic.jwt_auth import token_required
from logic.procedure_call import call_procedure_out_stat
from logic.request_payload import merged_payload
from logic.survey_aggregates import MIN_BUCKET_SIZE, build_breakdown
from logic.survey_response_types import (
    SCALE_TYPES,
    normalize_response_type,
    parse_answer_from_payload,
)

_HIDDEN = "hidden"


def _format_survey_row(row: dict) -> dict:
    row = json_safe_row(dict(row))
    row["creationDate"] = str(row.get("creationDate") or row.get("creationdate") or "")
    row["endDate"] = str(row.get("endDate") or row.get("enddate") or "")
    rt = normalize_response_type(row.get("responseType"))
    row["responseType"] = rt
    if rt in SCALE_TYPES:
        row["count_true"] = None
        row["count_false"] = None
        row["count_yes"] = None
        row["count_no"] = None
        row["count_unknown"] = None
    else:
        row["avg_rating"] = None
        row["count_1"] = None
        row["count_2"] = None
        row["count_3"] = None
        row["count_4"] = None
        row["count_5"] = None
        row["count_null"] = None
    if not row.get("questionText"):
        row["questionText"] = row.get("surveyText")
    return row


def _apply_results_visibility(rows: list[dict]) -> None:
    for idx, row in enumerate(rows):
        results_public = row.get("resultsPublic")
        see_before_voting = row.get("seeResultsBeforeVoting") or row.get("seeResultsbeforeVoting")
        user_has_voted = row.get("user_has_voted")
        if results_public == 0 or (user_has_voted == 0 and see_before_voting == 1):
            for key in (
                "count_true",
                "count_false",
                "count_yes",
                "count_no",
                "count_unknown",
                "avg_rating",
                "count_1",
                "count_2",
                "count_3",
                "count_4",
                "count_5",
                "count_null",
            ):
                if key in rows[idx]:
                    rows[idx][key] = _HIDDEN


class getSurveys(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            userID = merged_payload()["userID"]
        except Exception as e:
            return {"error": "incorrect post variables"}, 400

        if not userID:
            return {"error": "empty post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        survey_select = """
                SELECT
                    s.surveyID,
                    s.surveyText,
                    s.questionText,
                    s.details,
                    s.topicID,
                    st.slug AS topicSlug,
                    st.sortOrder AS topicSortOrder,
                    st.nameKey AS topicNameKey,
                    s.responseType,
                    s.creationdate,
                    s.enddate,
                    s.resultsPublic,
                    s.seeResultsbeforeVoting,
                    s.isActive,
                    uv.answer AS user_answer,
                    CASE WHEN uv.userID IS NOT NULL THEN 1 ELSE 0 END AS user_has_voted,
                    scale.avg_rating,
                    scale.count_1,
                    scale.count_2,
                    scale.count_3,
                    scale.count_4,
                    scale.count_5,
                    scale.count_null AS count_null,
                    bin.cnt_yes AS count_yes,
                    bin.cnt_no AS count_no,
                    bin.cnt_unknown AS count_unknown,
                    bin.cnt_yes AS count_true,
                    bin.cnt_no AS count_false
                FROM survey s
                INNER JOIN ballot b ON b.ballotID = s.surveyID AND b.ballotKind = 'SURVEY'
                LEFT JOIN surveyTopic st ON st.topicID = s.topicID
                LEFT JOIN surveyVotes uv
                    ON uv.surveyID = s.surveyID AND uv.userID = %(userid)s
                LEFT JOIN (
                    SELECT
                        surveyID,
                        ROUND(AVG(answer), 2) AS avg_rating,
                        SUM(CASE WHEN answer = 1 THEN 1 ELSE 0 END) AS count_1,
                        SUM(CASE WHEN answer = 2 THEN 1 ELSE 0 END) AS count_2,
                        SUM(CASE WHEN answer = 3 THEN 1 ELSE 0 END) AS count_3,
                        SUM(CASE WHEN answer = 4 THEN 1 ELSE 0 END) AS count_4,
                        SUM(CASE WHEN answer = 5 THEN 1 ELSE 0 END) AS count_5,
                        SUM(CASE WHEN answer IS NULL THEN 1 ELSE 0 END) AS count_null
                    FROM surveyVotes
                    WHERE answer BETWEEN 1 AND 5
                    GROUP BY surveyID
                ) AS scale ON scale.surveyID = s.surveyID
                LEFT JOIN (
                    SELECT
                        surveyID,
                        SUM(CASE WHEN answer = 1 THEN 1 ELSE 0 END) AS cnt_yes,
                        SUM(CASE WHEN answer = 0 THEN 1 ELSE 0 END) AS cnt_no,
                        SUM(CASE WHEN answer IS NULL THEN 1 ELSE 0 END) AS cnt_unknown
                    FROM surveyVotes
                    WHERE answer IN (0, 1) OR answer IS NULL
                    GROUP BY surveyID
                ) AS bin ON bin.surveyID = s.surveyID
                WHERE b.isActive = 1
                  AND COALESCE(b.editorialStatus, 'approved') = 'approved'
                ORDER BY COALESCE(st.sortOrder, 999), s.creationdate DESC
                """
        survey_select_legacy = survey_select.replace(
            "WHERE b.isActive = 1\n                  AND COALESCE(b.editorialStatus, 'approved') = 'approved'",
            "WHERE b.isActive = 1",
        )

        try:
            cursor.execute(survey_select, {"userid": userID})
            res = cursor.fetchall()
            conn.close()
        except Exception:
            try:
                cursor.execute(survey_select_legacy, {"userid": userID})
                res = cursor.fetchall()
                conn.close()
            except Exception:
                conn.close()
                return {"error": "SQL query fail"}, 500

        rows = [_format_survey_row(dict(r)) for r in res]
        _apply_results_visibility(rows)
        return rows, 200


class voteOnSurvey(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            sID = merged_payload()["sID"]
            userID = merged_payload()["userID"]
        except Exception as e:
            return {"error": "incorrect post variables"}, 400

        if sID is None or userID is None:
            return {"error": "empty post variables"}, 400
        if str(sID).strip() == "" or str(userID).strip() == "":
            return {"error": "empty post variables"}, 400

        try:
            sID = int(sID)
            userID = int(userID)
        except Exception as e:
            return {"error": "invalid post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        try:
            cursor.execute(
                """
                SELECT s.surveyID, s.responseType
                FROM survey s
                INNER JOIN ballot b ON b.ballotID = s.surveyID AND b.ballotKind = 'SURVEY'
                WHERE s.surveyID = %(sID)s
                  AND b.isActive = 1
                  AND COALESCE(b.editorialStatus, 'approved') = 'approved'
                """,
                {"sID": sID},
            )
            survey_row = cursor.fetchone()
            if not survey_row:
                cursor.execute(
                    """
                    SELECT s.surveyID, s.responseType
                    FROM survey s
                    INNER JOIN ballot b ON b.ballotID = s.surveyID AND b.ballotKind = 'SURVEY'
                    WHERE s.surveyID = %(sID)s AND b.isActive = 1
                    """,
                    {"sID": sID},
                )
                survey_row = cursor.fetchone()
            if not survey_row:
                conn.close()
                return {"error": "survey not found"}, 404

            response_type = normalize_response_type(survey_row.get("responseType"))
            answer, parse_err = parse_answer_from_payload(
                response_type, merged_payload()
            )
            if parse_err:
                conn.close()
                return {"error": parse_err}, 400

            res = call_procedure_out_stat(
                cursor,
                """
                CALL voteSurvey(%(userID)s, %(sID)s, %(answer)s, @stat)
                """,
                {"userID": userID, "sID": sID, "answer": answer},
            )
            conn.commit()
            conn.close()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail"}, 500

        if res == -1:
            return {"error": "quiz expired or not active"}, 400
        if res == -3:
            return {"error": "invalid response value"}, 400
        return {"message": "response saved"}, 200


class getSurveyResults(Resource):
    """Per-survey aggregates: national, province (region), municipality."""

    method_decorators = [token_required]

    def post(self):
        try:
            sID = merged_payload()["sID"]
            userID = merged_payload()["userID"]
        except Exception as e:
            return {"error": "incorrect post variables"}, 400

        if not sID or not userID:
            return {"error": "empty post variables"}, 400

        try:
            sID = int(sID)
            userID = int(userID)
        except Exception as e:
            return {"error": "invalid post variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)

        try:
            cursor.execute(
                """
                SELECT
                    s.surveyID,
                    s.responseType,
                    s.resultsPublic,
                    s.seeResultsbeforeVoting,
                    CASE WHEN uv.userID IS NOT NULL THEN 1 ELSE 0 END AS user_has_voted,
                    u.cityID,
                    u.provinceID
                FROM survey s
                INNER JOIN ballot b ON b.ballotID = s.surveyID AND b.ballotKind = 'SURVEY'
                LEFT JOIN surveyVotes uv
                    ON uv.surveyID = s.surveyID AND uv.userID = %(userID)s
                LEFT JOIN users u ON u.userID = %(userID)s
                WHERE s.surveyID = %(sID)s
                  AND b.isActive = 1
                  AND COALESCE(b.editorialStatus, 'approved') = 'approved'
                LIMIT 1
                """,
                {"sID": sID, "userID": userID},
            )
            meta = cursor.fetchone()
            if not meta:
                cursor.execute(
                    """
                    SELECT
                        s.surveyID,
                        s.responseType,
                        s.resultsPublic,
                        s.seeResultsbeforeVoting,
                        CASE WHEN uv.userID IS NOT NULL THEN 1 ELSE 0 END AS user_has_voted,
                        u.cityID,
                        u.provinceID
                    FROM survey s
                    INNER JOIN ballot b ON b.ballotID = s.surveyID AND b.ballotKind = 'SURVEY'
                    LEFT JOIN surveyVotes uv
                        ON uv.surveyID = s.surveyID AND uv.userID = %(userID)s
                    LEFT JOIN users u ON u.userID = %(userID)s
                    WHERE s.surveyID = %(sID)s AND b.isActive = 1
                    LIMIT 1
                    """,
                    {"sID": sID, "userID": userID},
                )
                meta = cursor.fetchone()
            if not meta:
                conn.close()
                return {"error": "survey not found"}, 404

            results_public = meta.get("resultsPublic")
            see_before = meta.get("seeResultsBeforeVoting") or meta.get("seeResultsbeforeVoting")
            user_has_voted = meta.get("user_has_voted")
            visible = results_public != 0 and not (
                user_has_voted == 0 and see_before == 1
            )

            breakdown = build_breakdown(
                cursor,
                sID,
                meta.get("responseType"),
                meta.get("cityID"),
                meta.get("provinceID"),
                visible,
            )
            conn.close()
        except Exception as e:
            conn.close()
            return {"error": "SQL query fail"}, 500

        return json_safe_data(
            {
                "surveyID": sID,
                "responseType": normalize_response_type(meta.get("responseType")),
                "resultsVisible": visible,
                "minBucketSize": MIN_BUCKET_SIZE,
                **breakdown,
            }
        ), 200


def register_user_survey_routes(api):
    api.add_resource(getSurveys, "/user/getSurveys")
    api.add_resource(voteOnSurvey, "/user/voteOnSurvey")
    api.add_resource(getSurveyResults, "/user/getSurveyResults")
