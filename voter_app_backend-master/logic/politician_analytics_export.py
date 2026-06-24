"""CSV and PDF export for Premium politician analytics (Week 6)."""
from __future__ import annotations

import csv
import io
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

# Never include sensitive fields in analytics exports.
_EXPORT_DENY = frozenset(
    {
        "passwordHash",
        "userID",
        "googleID",
        "stripeCustomerID",
        "stripePaymentIntentID",
        "stripeCheckoutSessionID",
        "stripePremiumSubscriptionID",
        "vCode",
        "expoPushToken",
        "deviceToken",
    }
)


def _sanitize_export_dict(data: dict[str, Any]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for key, value in data.items():
        if key in _EXPORT_DENY:
            continue
        if isinstance(value, dict):
            out[key] = _sanitize_export_dict(value)
        elif isinstance(value, list):
            out[key] = [
                _sanitize_export_dict(v) if isinstance(v, dict) else v for v in value
            ]
        else:
            out[key] = value
    return out


def analytics_to_csv(bundle: dict[str, Any]) -> str:
    safe = _sanitize_export_dict(bundle)
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Agora Premium Analytics Export"])
    writer.writerow(["figureId", safe.get("figureId", "")])
    writer.writerow(["minBucketSize", safe.get("minBucketSize", "")])
    writer.writerow([])

    for section, rows in (
        ("Age breakdown", safe.get("age") or []),
        ("Gender breakdown", safe.get("gender") or []),
        ("Territory breakdown", safe.get("territory") or []),
    ):
        writer.writerow([section])
        if not rows:
            writer.writerow(["(no data)"])
        else:
            headers = sorted({k for row in rows if isinstance(row, dict) for k in row.keys()})
            writer.writerow(headers)
            for row in rows:
                if isinstance(row, dict):
                    writer.writerow([row.get(h, "") for h in headers])
        writer.writerow([])

    trends = safe.get("trends") or {}
    for period in ("weekly", "monthly"):
        writer.writerow([f"{period.title()} trends"])
        rows = trends.get(period) or []
        if not rows:
            writer.writerow(["(no data)"])
        else:
            writer.writerow(["period", "yes", "no", "voteCount"])
            for row in rows:
                writer.writerow(
                    [row.get("period"), row.get("yes"), row.get("no"), row.get("voteCount")]
                )
        writer.writerow([])

    return buffer.getvalue()


def analytics_to_pdf(bundle: dict[str, Any]) -> bytes:
    safe = _sanitize_export_dict(bundle)
    buffer = io.BytesIO()
    styles = getSampleStyleSheet()
    doc = SimpleDocTemplate(buffer, pagesize=A4, title="Agora Premium Analytics")
    story = [
        Paragraph("Agora Premium Analytics", styles["Title"]),
        Spacer(1, 6 * mm),
        Paragraph(f"Figure ID: {safe.get('figureId', '—')}", styles["Normal"]),
        Paragraph(
            f"Minimum bucket size (k-anonymity): {safe.get('minBucketSize', '—')}",
            styles["Normal"],
        ),
        Spacer(1, 4 * mm),
    ]

    def _table(title: str, rows: list[dict[str, Any]]) -> None:
        story.append(Paragraph(title, styles["Heading2"]))
        if not rows:
            story.append(Paragraph("No data or all buckets suppressed for privacy.", styles["Normal"]))
            story.append(Spacer(1, 3 * mm))
            return
        headers = sorted({k for row in rows for k in row.keys()})
        data = [headers] + [[str(row.get(h, "")) for h in headers] for row in rows]
        table = Table(data, repeatRows=1)
        table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#7134B0")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("GRID", (0, 0), (-1, -1), 0.25, colors.grey),
                    ("FONTSIZE", (0, 0), (-1, -1), 8),
                ]
            )
        )
        story.append(table)
        story.append(Spacer(1, 4 * mm))

    _table("Age breakdown", safe.get("age") or [])
    _table("Gender breakdown", safe.get("gender") or [])
    _table("Territory breakdown", safe.get("territory") or [])
    _table("Weekly trends", (safe.get("trends") or {}).get("weekly") or [])
    _table("Monthly trends", (safe.get("trends") or {}).get("monthly") or [])

    doc.build(story)
    return buffer.getvalue()
