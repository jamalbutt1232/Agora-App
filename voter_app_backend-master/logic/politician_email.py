"""Politician email validation and optional institutional-domain signals.

Registration accepts any valid email (including Gmail and other personal providers).
Identity is confirmed by Agora’s manual verification workflow, not by domain blocking.
Institutional-domain helpers remain available as soft review signals only.
"""
from __future__ import annotations

import re

from logic.email_normalize import normalize_email

# Soft signal only — never used to reject registration.
_KNOWN_PERSONAL_EMAIL_DOMAINS = frozenset(
    {
        "gmail.com",
        "googlemail.com",
        "yahoo.com",
        "hotmail.com",
        "outlook.com",
        "live.com",
        "icloud.com",
        "me.com",
        "aol.com",
        "proton.me",
        "protonmail.com",
    }
)

_EMAIL_FORMAT_RE = re.compile(
    r"^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@"
    r"[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?"
    r"(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$"
)


def extract_email_domain(email: str) -> str:
    match = re.match(r"^[^@\s]+@([^@\s]+)$", normalize_email(email))
    if not match:
        return ""
    return match.group(1)


def _is_italian_municipal_domain(domain: str) -> bool:
    """
    Italian comune domains use label 'comune', not the substring in arbitrary names.
    Examples: comune.roma.it, milano.comune.it — not notmycomunity.it
    """
    if not domain.endswith(".it"):
        return False
    labels = domain.split(".")
    if len(labels) < 3:
        return False
    if labels[0] == "comune":
        return True
    return "comune" in labels[1:-1]


def is_known_personal_email_domain(email: str) -> bool:
    """Soft signal for admins/UI — does not block signup."""
    domain = extract_email_domain(email)
    return bool(domain) and domain in _KNOWN_PERSONAL_EMAIL_DOMAINS


def is_institutional_email_signal(email: str) -> bool:
    """
    Soft verification signal (gov / edu / Italian municipality patterns).
    Not required for registration; Agora still reviews applications manually.
    """
    domain = extract_email_domain(email)
    if not domain:
        return False
    if domain in _KNOWN_PERSONAL_EMAIL_DOMAINS:
        return False
    gov_like = (
        domain.endswith(".gov.it")
        or domain.endswith(".gov")
        or ".gov." in domain
    )
    edu_like = domain.endswith(".edu") or domain.endswith(".edu.it")
    return bool(gov_like or edu_like or _is_italian_municipal_domain(domain))


def validate_politician_email(email: str) -> tuple[bool, str | None]:
    """
    Validate politician registration email.

    Accepts any well-formed address after trim + lowercase normalization.
    Does not reject personal providers (Gmail, Outlook, Yahoo, iCloud, etc.).
    """
    trimmed = normalize_email(email)
    if not trimmed or "@" not in trimmed:
        return False, "invalid email"
    if len(trimmed) > 254 or not _EMAIL_FORMAT_RE.match(trimmed):
        return False, "invalid email"
    if not extract_email_domain(trimmed):
        return False, "invalid email"
    return True, None
