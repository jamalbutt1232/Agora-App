"""Politician-only GDPR data export — user-friendly JSON bundle."""
from __future__ import annotations

from datetime import datetime
from typing import Any

from logic.politician_service import (
    EXPORT_POLITICIAN_ONLY_ERROR,
    APPROVED_POLITICIAN_STATUS,
    fetch_status_history,
    load_active_citizen,
    serialize_politician_row,
)

_EXPORT_DENY = frozenset(
    {
        "passwordHash",
        "vCode",
        "googleID",
        "stripeCustomerID",
        "stripeCustomerID",
        "stripePaymentIntentID",
        "stripeCheckoutSessionID",
        "accountDeletedAt",
        "internalNotes",
        "expoPushToken",
    }
)


def _iso(value: Any) -> Any:
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, bytes):
        return int.from_bytes(value, "little") if value else 0
    return value


def _bit_bool(value: Any) -> bool:
    if value is None:
        return False
    if isinstance(value, bytes):
        return value in (b"\x01", b"\x01\x00")
    return bool(int(value))


def require_verified_politician_for_export(cursor, user_id: int) -> dict | None:
    """Active citizen linked to a verified politician account."""
    if not load_active_citizen(cursor, user_id):
        return None
    cursor.execute(
        """
        SELECT *
        FROM politicianAccount
        WHERE linkedUserID = %(uid)s
          AND accountStatus = %(status)s
        ORDER BY politicianID DESC
        LIMIT 1
        """,
        {"uid": int(user_id), "status": APPROVED_POLITICIAN_STATUS},
    )
    return cursor.fetchone()


def _vote_counts_for_ballot(cursor, ballot_id: int) -> dict[str, int]:
    cursor.execute(
        """
        SELECT
            SUM(CASE WHEN optionValue = 1 THEN 1 ELSE 0 END) AS yesVotes,
            SUM(CASE WHEN optionValue = 0 THEN 1 ELSE 0 END) AS noVotes,
            SUM(CASE WHEN optionValue IS NULL THEN 1 ELSE 0 END) AS abstainVotes,
            COUNT(*) AS totalVotes
        FROM ballotVote
        WHERE ballotID = %(id)s
        """,
        {"id": ballot_id},
    )
    row = cursor.fetchone() or {}
    return {
        "yesVotes": int(row.get("yesVotes") or 0),
        "noVotes": int(row.get("noVotes") or 0),
        "abstainVotes": int(row.get("abstainVotes") or 0),
        "totalVotes": int(row.get("totalVotes") or 0),
    }


def _format_ballot_submission(row: dict, vote_counts: dict) -> dict:
    status = row.get("editorialStatus") or ("approved" if row.get("isActive") else "pending_review")
    return {
        "id": int(row["ballotID"]),
        "title": row.get("titleText") or "",
        "details": row.get("details") or "",
        "type": "consultation" if row.get("ballotKind") == "CONSULTATION" else "poll",
        "status": status,
        "isLive": bool(row.get("isActive")),
        "submittedAt": _iso(row.get("creationDate")),
        "reviewedAt": _iso(row.get("reviewedAt")) if row.get("reviewedAt") else None,
        "startDate": _iso(row.get("startDate")) if row.get("startDate") else None,
        "endDate": _iso(row.get("endDate")) if row.get("endDate") else None,
        "rejectionReason": row.get("rejectionReason") or None,
        "votesReceived": vote_counts,
    }


def build_politician_export(cursor, user_id: int, politician_row: dict) -> dict:
    politician_id = int(politician_row["politicianID"])

    cursor.execute(
        """
        SELECT userID, Uname, email, gender, cityID, provinceID, age,
               signupDate, privacyAccepted, dataProcessingConsent,
               termsAccepted, notificationsConsent, consentAt, optOutStats
        FROM users WHERE userID = %(id)s
        """,
        {"id": user_id},
    )
    profile = cursor.fetchone() or {}

    cursor.execute(
        """
        SELECT pushEnabled, consultationAlerts, voteRenewalReminders, resultsAlerts
        FROM userNotificationPreference WHERE userID = %(uid)s
        """,
        {"uid": user_id},
    )
    notif_prefs = cursor.fetchone()

    try:
        cursor.execute(
            """
            SELECT b.*, GROUP_CONCAT(bl.cityID) AS cityIds
            FROM ballot b
            LEFT JOIN ballotLocation bl ON bl.ballotID = b.ballotID
            WHERE b.submittedByPoliticianID = %(pid)s
              AND b.ballotKind = 'CONSULTATION'
            GROUP BY b.ballotID
            ORDER BY b.creationDate DESC
            """,
            {"pid": politician_id},
        )
        consultation_rows = cursor.fetchall() or []
    except Exception:
        consultation_rows = []

    try:
        cursor.execute(
            """
            SELECT b.*, NULL AS cityIds
            FROM ballot b
            WHERE b.submittedByPoliticianID = %(pid)s
              AND b.ballotKind = 'SURVEY'
            ORDER BY b.creationDate DESC
            """,
            {"pid": politician_id},
        )
        poll_rows = cursor.fetchall() or []
    except Exception:
        poll_rows = []

    consultations = []
    polls = []
    moderation_history = []
    total_consultation_votes = 0
    total_poll_votes = 0
    approved_consultations = 0
    pending_consultations = 0
    approved_polls = 0
    pending_polls = 0

    for row in consultation_rows:
        bid = int(row["ballotID"])
        votes = _vote_counts_for_ballot(cursor, bid)
        total_consultation_votes += votes["totalVotes"]
        item = _format_ballot_submission(row, votes)
        if row.get("cityIds"):
            item["targetCityIds"] = [int(x) for x in str(row["cityIds"]).split(",") if x.strip()]
        consultations.append(item)
        status = item["status"]
        if status == "approved" and item["isLive"]:
            approved_consultations += 1
        elif status in ("pending_review", "changes_requested", "payment_pending"):
            pending_consultations += 1

        cursor.execute(
            """
            SELECT status, note, changedAt
            FROM consultationStatusHistory
            WHERE ballotID = %(id)s
            ORDER BY changedAt ASC, historyID ASC
            """,
            {"id": bid},
        )
        for hist in cursor.fetchall() or []:
            moderation_history.append(
                {
                    "ballotId": bid,
                    "ballotTitle": item["title"],
                    "ballotType": "consultation",
                    "status": hist.get("status"),
                    "note": hist.get("note"),
                    "changedAt": _iso(hist.get("changedAt")),
                }
            )

    for row in poll_rows:
        bid = int(row["ballotID"])
        votes = _vote_counts_for_ballot(cursor, bid)
        total_poll_votes += votes["totalVotes"]
        item = _format_ballot_submission(row, votes)
        polls.append(item)
        status = item["status"]
        if status == "approved" and item["isLive"]:
            approved_polls += 1
        elif status in ("pending_review", "changes_requested"):
            pending_polls += 1

        cursor.execute(
            """
            SELECT status, note, changedAt
            FROM consultationStatusHistory
            WHERE ballotID = %(id)s
            ORDER BY changedAt ASC, historyID ASC
            """,
            {"id": bid},
        )
        for hist in cursor.fetchall() or []:
            moderation_history.append(
                {
                    "ballotId": bid,
                    "ballotTitle": item["title"],
                    "ballotType": "poll",
                    "status": hist.get("status"),
                    "note": hist.get("note"),
                    "changedAt": _iso(hist.get("changedAt")),
                }
            )

    pol_public = serialize_politician_row(politician_row)
    pol_public.pop("internalNotes", None)

    status_history = fetch_status_history(cursor, politician_id)

    return {
        "exportedAt": datetime.utcnow().isoformat() + "Z",
        "exportType": "verified_politician",
        "account": {
            "displayName": profile.get("Uname") or "",
            "email": profile.get("email") or "",
            "gender": profile.get("gender") or "",
            "age": profile.get("age"),
            "cityId": profile.get("cityID"),
            "provinceId": profile.get("provinceID"),
            "memberSince": _iso(profile.get("signupDate")),
        },
        "privacyAndNotifications": {
            "privacyConsent": {
                "privacyPolicyAccepted": _bit_bool(profile.get("privacyAccepted")),
                "dataProcessingConsent": _bit_bool(profile.get("dataProcessingConsent")),
                "termsAccepted": _bit_bool(profile.get("termsAccepted")),
                "notificationsConsent": _bit_bool(profile.get("notificationsConsent")),
                "consentRecordedAt": _iso(profile.get("consentAt")),
                "statisticsOptOut": _bit_bool(profile.get("optOutStats")),
            },
            "notificationPreferences": (
                {
                    "pushEnabled": _bit_bool(notif_prefs.get("pushEnabled", 1)),
                    "consultationAlerts": _bit_bool(notif_prefs.get("consultationAlerts", 1)),
                    "voteRenewalReminders": _bit_bool(
                        notif_prefs.get("voteRenewalReminders", 1)
                    ),
                    "resultsAlerts": _bit_bool(notif_prefs.get("resultsAlerts", 1)),
                }
                if notif_prefs
                else None
            ),
        },
        "politicianProfile": {
            "applicationId": pol_public.get("id"),
            "fullName": pol_public.get("fullName"),
            "email": pol_public.get("email"),
            "role": pol_public.get("role"),
            "organization": pol_public.get("organization"),
            "territory": {
                "type": pol_public.get("territoryType"),
                "label": pol_public.get("territoryLabel"),
            },
            "verificationStatus": pol_public.get("status"),
            "paymentStatus": pol_public.get("paymentStatus"),
            "verifiedAt": pol_public.get("decisionAt"),
            "submittedAt": pol_public.get("submittedAt"),
            "publicFigureId": pol_public.get("figureId"),
            "officialSourceUrl": pol_public.get("officialSourceUrl"),
            "verificationHistory": status_history,
        },
        "submittedConsultations": consultations,
        "submittedPolls": polls,
        "moderationHistory": moderation_history,
        "activitySummary": {
            "consultationsSubmitted": len(consultations),
            "consultationsApprovedAndLive": approved_consultations,
            "consultationsPendingReview": pending_consultations,
            "pollsSubmitted": len(polls),
            "pollsApprovedAndLive": approved_polls,
            "pollsPendingReview": pending_polls,
            "totalVotesOnConsultations": total_consultation_votes,
            "totalVotesOnPolls": total_poll_votes,
        },
    }


def export_error_if_not_politician(politician_row: dict | None) -> tuple[dict, int] | None:
    if politician_row:
        return None
    return {"error": EXPORT_POLITICIAN_ONLY_ERROR}, 403
