"""Politician-only consultation and poll submission — pending editorial review."""
from __future__ import annotations

from flask import jsonify
from flask_restful import Resource

from logic.ballot_submission import submit_consultation_for_review, submit_survey_for_review
from logic.ballot_options import seed_ballot_options
from logic.db import DB
from logic.jwt_auth import bearer_token_from_request
from logic.politician_service import (
    SUBMISSION_DENIED_ERROR,
    load_approved_politician_for_submission,
    validate_submission_cities,
)
from logic.request_payload import merged_payload
from logic.sql_errors import log_handler_error
from logic.survey_response_types import ALL_RESPONSE_TYPES, normalize_response_type


def _parse_bool_bit(raw) -> int | None:
    try:
        return 1 if int(raw) else 0
    except (TypeError, ValueError):
        return None


def _require_approved_politician():
    token = bearer_token_from_request()
    if not token:
        return None, ({"error": "authentication required"}, 401)

    conn = DB.connection.get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        row = load_approved_politician_for_submission(cursor, token)
    finally:
        conn.close()

    if not row:
        return None, ({"error": SUBMISSION_DENIED_ERROR}, 403)
    return row, None


class PoliticianSubmitConsultation(Resource):
    """POST /politician/consultation-requests — verified politicians only."""

    def post(self):
        politician_row, err = _require_approved_politician()
        if err:
            return err

        try:
            city_raw = merged_payload()["cityID"]
            q_text = merged_payload()["qText"]
            end_date = merged_payload()["endDate"]
            srbv = merged_payload()["srbv"]
            details = merged_payload()["details"]
            results_public = merged_payload()["resultsPublic"]
        except Exception as exc:
            log_handler_error(exc)
            return {"error": "incorrect post variables"}, 400

        if not city_raw or not q_text or not end_date or not srbv or not results_public or not details:
            return {"error": "empty post variables"}, 400

        results_public_bit = _parse_bool_bit(results_public)
        srbv_bit = _parse_bool_bit(srbv)
        if results_public_bit is None or srbv_bit is None:
            return {"error": "invalid boolean fields"}, 400

        try:
            city_ids = [int(x) for x in str(city_raw).split(",") if str(x).strip()]
        except (TypeError, ValueError):
            return {"error": "invalid cityID"}, 400

        city_err = validate_submission_cities(politician_row, city_ids)
        if city_err:
            return {"error": city_err}, 403

        politician_id = int(politician_row["politicianID"])
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            ballot_id = submit_consultation_for_review(
                cursor,
                city_ids=city_ids,
                q_text=q_text.strip(),
                end_date=end_date,
                results_public=results_public_bit,
                srbv=srbv_bit,
                details=details.strip(),
                politician_id=politician_id,
            )
            conn.commit()
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500
        conn.close()

        return {
            "message": "submitted for review",
            "consultationId": ballot_id,
            "status": "pending_review",
        }, 200


class PoliticianSubmitPoll(Resource):
    """POST /politician/poll-requests — verified politicians only (surveys/polls)."""

    def post(self):
        politician_row, err = _require_approved_politician()
        if err:
            return err

        try:
            p = merged_payload()
            question_text = (p.get("questionText") or p.get("sText") or "").strip()
            s_text = (p.get("sText") or question_text).strip()
            end_date = p["endDate"]
            srbv = p.get("srbv", "1")
            details = p["details"]
            results_public = p.get("resultsPublic", "1")
            response_type = (p.get("responseType") or "BINARY_NULLABLE").strip().upper()
            topic_raw = (p.get("topicID") or "").strip()
        except Exception as exc:
            log_handler_error(exc)
            return {"error": "incorrect post variables"}, 400

        if not question_text or not end_date or not details:
            return {"error": "empty post variables"}, 400

        results_public_bit = _parse_bool_bit(results_public)
        srbv_bit = _parse_bool_bit(srbv)
        if results_public_bit is None or srbv_bit is None:
            return {"error": "invalid boolean fields"}, 400

        response_type = normalize_response_type(response_type)
        if response_type not in ALL_RESPONSE_TYPES:
            return {"error": "invalid responseType"}, 400

        topic_id = None
        if topic_raw:
            try:
                topic_id = int(topic_raw)
            except ValueError:
                return {"error": "invalid topicID"}, 400

        politician_id = int(politician_row["politicianID"])
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            ballot_id = submit_survey_for_review(
                cursor,
                s_text=s_text.strip(),
                question_text=question_text,
                end_date=end_date,
                results_public=results_public_bit,
                srbv=srbv_bit,
                details=details.strip(),
                response_type=response_type,
                topic_id=topic_id,
                politician_id=politician_id,
                seed_options_fn=seed_ballot_options,
            )
            conn.commit()
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "SQL query fail"}, 500
        conn.close()

        return {
            "message": "submitted for review",
            "pollId": ballot_id,
            "status": "pending_review",
        }, 200


class BlockCitizenConsultationSubmission(Resource):
    """Explicit 403 — citizens cannot create consultation requests."""

    def post(self):
        return {"error": SUBMISSION_DENIED_ERROR}, 403


class BlockCitizenPollSubmission(Resource):
    """Explicit 403 — citizens cannot create poll requests."""

    def post(self):
        return {"error": SUBMISSION_DENIED_ERROR}, 403


def register_politician_submission_routes(api) -> None:
    api.add_resource(PoliticianSubmitConsultation, "/politician/consultation-requests")
    api.add_resource(PoliticianSubmitPoll, "/politician/poll-requests")


def register_citizen_submission_blocks(api) -> None:
    api.add_resource(BlockCitizenConsultationSubmission, "/user/submitConsultation")
    api.add_resource(BlockCitizenPollSubmission, "/user/submitPoll")
