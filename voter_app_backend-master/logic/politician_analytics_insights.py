"""Unified Premium insights for votes, consultations, and polls."""
from __future__ import annotations

from typing import Any

from logic.politician_analytics_queries import (
    fetch_age_breakdown,
    fetch_figure_vote_summary,
    fetch_gender_breakdown,
    fetch_territory_breakdown,
    fetch_trends,
)
from logic.politician_ballot_analytics_queries import (
    fetch_ballot_age_breakdown,
    fetch_ballot_gender_breakdown,
    fetch_ballot_summary,
    fetch_ballot_territory_breakdown,
    fetch_ballot_trends,
    fetch_poll_rating_distribution,
    fetch_politician_ballots,
)
from logic.premium_anonymity import MIN_BUCKET_SIZE

VALID_SOURCES = frozenset({"votes", "consultation", "poll"})


def build_analytics_catalog(cursor, politician_row: dict[str, Any]) -> dict[str, Any]:
    politician_id = int(politician_row["politicianID"])
    figure_id = int(politician_row["figureID"])
    vote_summary = fetch_figure_vote_summary(cursor, figure_id)
    consultations = fetch_politician_ballots(cursor, politician_id, kind="consultation")
    polls = fetch_politician_ballots(cursor, politician_id, kind="poll")
    return {
        "figureId": figure_id,
        "politicianId": politician_id,
        "votes": vote_summary,
        "consultations": consultations,
        "polls": polls,
        "privacyNote": vote_summary.get("privacyNote"),
        "minBucketSize": MIN_BUCKET_SIZE,
    }


def build_premium_insights(
    cursor,
    politician_row: dict[str, Any],
    *,
    source: str,
    ballot_id: int | None = None,
    period: str = "weekly",
    territory_level: str = "province",
) -> dict[str, Any]:
    normalized = (source or "").strip().lower()
    if normalized not in VALID_SOURCES:
        raise ValueError("invalid analytics source")

    politician_id = int(politician_row["politicianID"])
    figure_id = int(politician_row["figureID"])

    if normalized == "votes":
        summary = fetch_figure_vote_summary(cursor, figure_id)
        return {
            "source": "votes",
            "figureId": figure_id,
            "ballotId": None,
            "period": period,
            "territoryLevel": territory_level,
            "summary": summary,
            "age": fetch_age_breakdown(cursor, figure_id),
            "gender": fetch_gender_breakdown(cursor, figure_id),
            "territory": fetch_territory_breakdown(cursor, figure_id, territory_level),
            "trends": fetch_trends(cursor, figure_id, period),
            "ratingDistribution": [],
            "privacyNote": summary.get("privacyNote"),
            "minBucketSize": MIN_BUCKET_SIZE,
        }

    ballot_source = "consultation" if normalized == "consultation" else "poll"
    summary = fetch_ballot_summary(
        cursor,
        politician_id,
        source=ballot_source,
        ballot_id=ballot_id,
    )
    payload: dict[str, Any] = {
        "source": normalized,
        "figureId": figure_id,
        "ballotId": ballot_id,
        "period": period,
        "territoryLevel": territory_level,
        "summary": summary,
        "age": fetch_ballot_age_breakdown(
            cursor,
            politician_id,
            source=ballot_source,
            ballot_id=ballot_id,
        ),
        "gender": fetch_ballot_gender_breakdown(
            cursor,
            politician_id,
            source=ballot_source,
            ballot_id=ballot_id,
        ),
        "territory": fetch_ballot_territory_breakdown(
            cursor,
            politician_id,
            source=ballot_source,
            ballot_id=ballot_id,
            level=territory_level,
        ),
        "trends": fetch_ballot_trends(
            cursor,
            politician_id,
            source=ballot_source,
            ballot_id=ballot_id,
            period=period,
        ),
        "ratingDistribution": [],
        "privacyNote": summary.get("privacyNote"),
        "minBucketSize": MIN_BUCKET_SIZE,
    }
    if normalized == "poll":
        payload["ratingDistribution"] = fetch_poll_rating_distribution(
            cursor,
            politician_id,
            ballot_id=ballot_id,
        )
    return payload
