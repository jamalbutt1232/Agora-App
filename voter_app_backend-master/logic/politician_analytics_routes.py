"""Premium politician analytics REST routes (Week 6)."""
from __future__ import annotations

from flask import Response, jsonify, request
from flask_restful import Resource

from logic.db import DB
from logic.jwt_auth import bearer_token_from_request, token_required
from logic.politician_analytics_export import analytics_to_csv, analytics_to_pdf
from logic.politician_analytics_insights import (
    build_analytics_catalog,
    build_premium_insights,
)
from logic.politician_analytics_queries import (
    build_analytics_bundle,
    fetch_age_breakdown,
    fetch_gender_breakdown,
    fetch_map_analytics,
    fetch_territory_breakdown,
    fetch_trends,
)
from logic.politician_premium_service import (
    is_premium_active,
    premium_payload_from_row,
    require_premium_politician_row,
    require_verified_politician_row,
)
from logic.politician_premium_stripe import (
    complete_premium_checkout_session,
    create_premium_checkout_session,
)
from logic.politician_stripe import stripe_config_error
from logic.sql_errors import log_handler_error


def _resolve_premium_row(cursor):
    token = bearer_token_from_request()
    return require_premium_politician_row(cursor, token)


class PoliticianPremiumStatus(Resource):
    """GET /politician/premium/status — verified politicians see premium state."""

    method_decorators = [token_required]

    def get(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row = require_verified_politician_row(cursor)
            if not row:
                conn.close()
                return {"error": "verified politician profile required"}, 403
            payload = premium_payload_from_row(row)
            conn.close()
            return jsonify(payload)
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "request failed"}, 500


class PoliticianPremiumCheckout(Resource):
    """POST /politician/premium/checkout — Stripe subscription checkout."""

    method_decorators = [token_required]

    def post(self):
        err = stripe_config_error()
        if err:
            return {"error": err}, 503

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row = require_verified_politician_row(cursor)
            conn.close()
            if not row:
                return {"error": "verified politician profile required"}, 403
            politician_id = int(row["politicianID"])
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "request failed"}, 500

        use_mobile = (request.args.get("mobile") or "").lower() in ("1", "true", "yes")
        result = create_premium_checkout_session(politician_id, use_mobile_urls=use_mobile)
        if not result.get("checkoutUrl"):
            code = 400
            if result.get("alreadyActive"):
                code = 409
            return {"error": result.get("error") or "checkout unavailable"}, code
        return jsonify(result)


class PoliticianPremiumComplete(Resource):
    """GET /politician/premium/complete?session_id= — sync Premium after Stripe redirect (web)."""

    method_decorators = [token_required]

    def get(self):
        session_id = (request.args.get("session_id") or "").strip()
        if not session_id:
            return {"error": "session_id required"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row = require_verified_politician_row(cursor)
            conn.close()
            if not row:
                return {"error": "verified politician profile required"}, 403
            politician_id = int(row["politicianID"])
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "request failed"}, 500

        result = complete_premium_checkout_session(politician_id, session_id)
        if not result.get("ok"):
            return {"error": result.get("error") or "premium verification failed"}, 400
        return jsonify(result)


class PoliticianPremiumCompleteSession(Resource):
    """POST /politician/premium/complete-session — sync Premium after mobile Stripe redirect."""

    method_decorators = [token_required]

    def post(self):
        body = request.get_json(silent=True) or {}
        if not isinstance(body, dict):
            return {"error": "invalid JSON body"}, 400

        session_id = str(body.get("sessionId") or body.get("session_id") or "").strip()
        if not session_id:
            return {"error": "sessionId required"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row = require_verified_politician_row(cursor)
            conn.close()
            if not row:
                return {"error": "verified politician profile required"}, 403
            politician_id = int(row["politicianID"])
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "request failed"}, 500

        result = complete_premium_checkout_session(politician_id, session_id)
        if not result.get("ok"):
            return {"error": result.get("error") or "premium verification failed"}, 400
        return jsonify(result)


class PoliticianAnalyticsCatalog(Resource):
    """GET /politician/analytics/catalog — ballots + vote totals for Premium filters."""

    method_decorators = [token_required]

    def get(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row, err = _resolve_premium_row(cursor)
            if err:
                conn.close()
                return {"error": err}, 403
            payload = build_analytics_catalog(cursor, row)
            conn.close()
            return jsonify(payload)
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "analytics unavailable"}, 500


class PoliticianAnalyticsInsights(Resource):
    """GET /politician/analytics/insights — demographics by votes, consultation, or poll."""

    method_decorators = [token_required]

    def get(self):
        source = (request.args.get("source") or "votes").strip().lower()
        period = (request.args.get("period") or "weekly").strip().lower()
        territory_level = (request.args.get("territoryLevel") or request.args.get("level") or "province").strip().lower()
        ballot_raw = request.args.get("ballotId")
        ballot_id = None
        if ballot_raw not in (None, "", "all"):
            try:
                ballot_id = int(ballot_raw)
            except (TypeError, ValueError):
                return {"error": "invalid ballotId"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row, err = _resolve_premium_row(cursor)
            if err:
                conn.close()
                return {"error": err}, 403
            payload = build_premium_insights(
                cursor,
                row,
                source=source,
                ballot_id=ballot_id,
                period=period,
                territory_level=territory_level,
            )
            conn.close()
            return jsonify(payload)
        except ValueError as exc:
            conn.close()
            return {"error": str(exc)}, 400
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "analytics unavailable"}, 500


class PoliticianAnalyticsDemographics(Resource):
    """GET /politician/analytics/demographics — age + gender (Premium)."""

    method_decorators = [token_required]

    def get(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row, err = _resolve_premium_row(cursor)
            if err:
                conn.close()
                return {"error": err}, 403
            figure_id = int(row["figureID"])
            payload = {
                "figureId": figure_id,
                "age": fetch_age_breakdown(cursor, figure_id),
                "gender": fetch_gender_breakdown(cursor, figure_id),
            }
            conn.close()
            return jsonify(payload)
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "analytics unavailable"}, 500


class PoliticianAnalyticsTerritory(Resource):
    """GET /politician/analytics/territory?level=province|municipality|national"""

    method_decorators = [token_required]

    def get(self):
        level = request.args.get("level") or "province"
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row, err = _resolve_premium_row(cursor)
            if err:
                conn.close()
                return {"error": err}, 403
            figure_id = int(row["figureID"])
            payload = {
                "figureId": figure_id,
                "level": level,
                "buckets": fetch_territory_breakdown(cursor, figure_id, level),
            }
            conn.close()
            return jsonify(payload)
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "analytics unavailable"}, 500


class PoliticianAnalyticsTrends(Resource):
    """GET /politician/analytics/trends?period=weekly|monthly"""

    method_decorators = [token_required]

    def get(self):
        period = request.args.get("period") or "weekly"
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row, err = _resolve_premium_row(cursor)
            if err:
                conn.close()
                return {"error": err}, 403
            figure_id = int(row["figureID"])
            payload = {
                "figureId": figure_id,
                "period": period,
                "points": fetch_trends(cursor, figure_id, period),
            }
            conn.close()
            return jsonify(payload)
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "analytics unavailable"}, 500


class PoliticianAnalyticsMap(Resource):
    """GET /politician/analytics/map?level=national|province&parentId="""

    method_decorators = [token_required]

    def get(self):
        level = request.args.get("level") or "national"
        parent_raw = request.args.get("parentId")
        parent_id = int(parent_raw) if parent_raw and str(parent_raw).isdigit() else None
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row, err = _resolve_premium_row(cursor)
            if err:
                conn.close()
                return {"error": err}, 403
            figure_id = int(row["figureID"])
            payload = fetch_map_analytics(cursor, figure_id, level=level, parent_id=parent_id)
            conn.close()
            return jsonify(payload)
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "analytics unavailable"}, 500


class PoliticianAnalyticsExport(Resource):
    """GET /politician/analytics/export?format=csv|pdf"""

    method_decorators = [token_required]

    def get(self):
        fmt = (request.args.get("format") or "csv").lower()
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row, err = _resolve_premium_row(cursor)
            if err:
                conn.close()
                return {"error": err}, 403
            figure_id = int(row["figureID"])
            bundle = build_analytics_bundle(cursor, figure_id)
            conn.close()

            if fmt == "pdf":
                pdf_bytes = analytics_to_pdf(bundle)
                return Response(
                    pdf_bytes,
                    mimetype="application/pdf",
                    headers={
                        "Content-Disposition": 'attachment; filename="agora-premium-analytics.pdf"'
                    },
                )
            csv_text = analytics_to_csv(bundle)
            return Response(
                csv_text,
                mimetype="text/csv",
                headers={
                    "Content-Disposition": 'attachment; filename="agora-premium-analytics.csv"'
                },
            )
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "export failed"}, 500


class PoliticianAnalyticsSummary(Resource):
    """GET /politician/analytics/summary — locked preview for non-Premium."""

    method_decorators = [token_required]

    def get(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            row = require_verified_politician_row(cursor)
            if not row:
                conn.close()
                return {"error": "verified politician profile required"}, 403
            premium = premium_payload_from_row(row)
            locked = not is_premium_active(row)
            payload = {
                **premium,
                "locked": locked,
                "features": {
                    "demographics": not locked,
                    "territory": not locked,
                    "trends": not locked,
                    "map": not locked,
                    "export": not locked,
                },
            }
            conn.close()
            return jsonify(payload)
        except Exception as exc:
            conn.close()
            log_handler_error(exc)
            return {"error": "request failed"}, 500


def register_politician_analytics_routes(api) -> None:
    api.add_resource(PoliticianPremiumStatus, "/politician/premium/status")
    api.add_resource(PoliticianPremiumCheckout, "/politician/premium/checkout")
    api.add_resource(PoliticianPremiumComplete, "/politician/premium/complete")
    api.add_resource(PoliticianPremiumCompleteSession, "/politician/premium/complete-session")
    api.add_resource(PoliticianAnalyticsSummary, "/politician/analytics/summary")
    api.add_resource(PoliticianAnalyticsCatalog, "/politician/analytics/catalog")
    api.add_resource(PoliticianAnalyticsInsights, "/politician/analytics/insights")
    api.add_resource(PoliticianAnalyticsDemographics, "/politician/analytics/demographics")
    api.add_resource(PoliticianAnalyticsTerritory, "/politician/analytics/territory")
    api.add_resource(PoliticianAnalyticsTrends, "/politician/analytics/trends")
    api.add_resource(PoliticianAnalyticsMap, "/politician/analytics/map")
    api.add_resource(PoliticianAnalyticsExport, "/politician/analytics/export")
