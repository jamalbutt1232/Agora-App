"""Politician institutional email rules — configurable via `.env`."""
from __future__ import annotations

import os
import re

from logic.app_config import _env


def _domain_set(env_key: str) -> frozenset[str]:
    raw = os.environ.get(env_key, "").strip()
    if not raw:
        return frozenset()
    return frozenset(d.strip().lower() for d in raw.split(",") if d.strip())


def politician_blocked_email_domains() -> frozenset[str]:
    default = "gmail.com,googlemail.com,yahoo.com,hotmail.com,outlook.com,icloud.com,aol.com,proton.me,protonmail.com"
    raw = os.environ.get("POLITICIAN_BLOCKED_EMAIL_DOMAINS", default)
    return frozenset(d.strip().lower() for d in raw.split(",") if d.strip())


def politician_allowed_email_domains() -> frozenset[str]:
    return _domain_set("POLITICIAN_ALLOWED_EMAIL_DOMAINS")


def politician_require_institutional_email() -> bool:
    return _env("POLITICIAN_REQUIRE_INSTITUTIONAL_EMAIL", "false").lower() in (
        "1",
        "true",
        "yes",
        "on",
    )


def extract_email_domain(email: str) -> str:
    match = re.match(r"^[^@\s]+@([^@\s]+)$", (email or "").strip().lower())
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


def validate_politician_email(email: str) -> tuple[bool, str | None]:
    """Return (ok, error_message)."""
    trimmed = (email or "").strip().lower()
    if not trimmed or "@" not in trimmed:
        return False, "invalid email"
    domain = extract_email_domain(trimmed)
    if not domain:
        return False, "invalid email"

    allowed = politician_allowed_email_domains()
    if allowed and domain not in allowed:
        return False, "email domain is not on the allowed institutional list"

    blocked = politician_blocked_email_domains()
    if domain in blocked:
        return False, "personal email domains are not permitted for politician registration"

    if politician_require_institutional_email() and not allowed:
        gov_like = (
            domain.endswith(".gov.it")
            or domain.endswith(".gov")
            or ".gov." in domain
        )
        edu_like = domain.endswith(".edu") or domain.endswith(".edu.it")
        if not (gov_like or edu_like or _is_italian_municipal_domain(domain)):
            return False, "an institutional email address is required"

    return True, None
