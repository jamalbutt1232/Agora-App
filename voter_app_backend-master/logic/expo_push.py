"""Expo Push API helper — send, validate tokens, purge invalid registrations."""
from __future__ import annotations

import json
import logging
import os
import re

import requests

logger = logging.getLogger(__name__)

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"
EXPO_TOKEN_RE = re.compile(
    r"^(Exponent|Expo)PushToken\[[A-Za-z0-9._-]+\]$",
)

INVALID_TOKEN_ERRORS = frozenset(
    {
        "DeviceNotRegistered",
        "InvalidCredentials",
        "MessageTooBig",
        "MessageRateExceeded",
    }
)


def is_valid_expo_push_token(token: str) -> bool:
    return bool(EXPO_TOKEN_RE.match((token or "").strip()))


def send_expo_push(
    tokens: list[str],
    *,
    title: str,
    body: str,
    data: dict | None = None,
) -> dict:
    """Send push notifications via Expo Push API. Never raises."""
    clean_tokens = [t.strip() for t in tokens if t and is_valid_expo_push_token(t)]
    if not clean_tokens:
        return {"sent": 0, "skipped": "no valid tokens", "invalidTokens": []}

    messages = [
        {
            "to": token,
            "title": (title or "")[:200],
            "body": (body or "")[:500],
            "data": data or {},
            "sound": "default",
        }
        for token in clean_tokens
    ]

    headers = {
        "Accept": "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
    }
    access_token = os.environ.get("EXPO_ACCESS_TOKEN", "").strip()
    if access_token:
        headers["Authorization"] = f"Bearer {access_token}"

    try:
        resp = requests.post(
            EXPO_PUSH_URL,
            headers=headers,
            data=json.dumps(messages),
            timeout=15,
        )
        resp.raise_for_status()
        payload = resp.json()
        invalid = _invalid_tokens_from_response(payload, clean_tokens)
        return {
            "sent": len(clean_tokens) - len(invalid),
            "response": payload,
            "invalidTokens": invalid,
        }
    except Exception as exc:
        logger.warning("Expo push request failed: %s", exc)
        return {"sent": 0, "error": str(exc), "invalidTokens": []}


def _invalid_tokens_from_response(payload: dict, tokens: list[str]) -> list[str]:
    invalid: list[str] = []
    tickets = payload.get("data") or []
    if not isinstance(tickets, list):
        return invalid
    for ticket, token in zip(tickets, tokens):
        if not isinstance(ticket, dict):
            continue
        if ticket.get("status") != "error":
            continue
        details = ticket.get("details") or {}
        err = details.get("error") if isinstance(details, dict) else None
        if err in INVALID_TOKEN_ERRORS or err == "DeviceNotRegistered":
            invalid.append(token)
    return invalid


def purge_invalid_push_tokens(cursor, tokens: list[str]) -> int:
    if not tokens:
        return 0
    removed = 0
    for token in tokens:
        try:
            cursor.execute(
                "DELETE FROM userDeviceToken WHERE expoPushToken = %(t)s",
                {"t": token},
            )
            removed += cursor.rowcount or 0
        except Exception as exc:
            logger.debug("purge push token skipped: %s", exc)
    return removed
