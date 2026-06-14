"""Render verified-politician data export as a readable PDF."""
from __future__ import annotations

import io
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def _safe(value: Any) -> str:
    if value is None:
        return "—"
    if isinstance(value, bool):
        return "Yes" if value else "No"
    return str(value)


def _section_title(text: str, styles) -> Paragraph:
    return Paragraph(text, styles["Heading2"])


def _kv_table(rows: list[tuple[str, str]], col_widths=None) -> Table:
    data = [["Field", "Value"], *rows]
    table = Table(data, colWidths=col_widths or [55 * mm, 120 * mm])
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#7134B0")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("GRID", (0, 0), (-1, -1), 0.25, colors.grey),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F7F4FB")]),
            ]
        )
    )
    return table


def _ballot_table(items: list[dict], title_col: str = "title") -> Table | Paragraph:
    if not items:
        return Paragraph("No items.", getSampleStyleSheet()["Normal"])
    headers = ["ID", "Title", "Status", "Live", "Total votes"]
    data = [headers]
    for item in items:
        votes = item.get("votesReceived") or {}
        data.append(
            [
                _safe(item.get("id")),
                _safe(item.get(title_col) or item.get("title")),
                _safe(item.get("status")),
                _safe(item.get("isLive")),
                _safe(votes.get("totalVotes")),
            ]
        )
    table = Table(data, colWidths=[15 * mm, 70 * mm, 35 * mm, 15 * mm, 25 * mm])
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#7134B0")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.25, colors.grey),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )
    return table


def render_politician_export_pdf(bundle: dict) -> bytes:
    """Build PDF bytes from the safe politician export JSON bundle."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title="AGORApp Politician Data Export",
    )
    styles = getSampleStyleSheet()
    styles.add(
        ParagraphStyle(
            name="Subtitle",
            parent=styles["Normal"],
            fontSize=10,
            textColor=colors.HexColor("#555555"),
        )
    )

    account = bundle.get("account") or {}
    pol = bundle.get("politicianProfile") or {}
    privacy = bundle.get("privacyAndNotifications") or {}
    activity = bundle.get("activitySummary") or {}
    territory = pol.get("territory") or {}

    story: list = [
        Paragraph("AGORApp Politician Data Export", styles["Title"]),
        Paragraph(
            f"Exported: {_safe(bundle.get('exportedAt'))}",
            styles["Subtitle"],
        ),
        Spacer(1, 8 * mm),
        _section_title("Account", styles),
        Spacer(1, 2 * mm),
        _kv_table(
            [
                ("Display name", _safe(account.get("displayName"))),
                ("Email", _safe(account.get("email"))),
                ("Member since", _safe(account.get("memberSince"))),
                ("Gender", _safe(account.get("gender"))),
                ("Age", _safe(account.get("age"))),
            ]
        ),
        Spacer(1, 6 * mm),
        _section_title("Politician profile", styles),
        Spacer(1, 2 * mm),
        _kv_table(
            [
                ("Full name", _safe(pol.get("fullName"))),
                ("Role", _safe(pol.get("role"))),
                ("Organization", _safe(pol.get("organization"))),
                ("Territory", f"{_safe(territory.get('type'))} — {_safe(territory.get('label'))}"),
                ("Verification status", _safe(pol.get("verificationStatus"))),
                ("Payment status", _safe(pol.get("paymentStatus"))),
                ("Verified at", _safe(pol.get("verifiedAt"))),
                ("Submitted at", _safe(pol.get("submittedAt"))),
                ("Public figure ID", _safe(pol.get("publicFigureId"))),
            ]
        ),
        Spacer(1, 6 * mm),
        _section_title("Activity summary", styles),
        Spacer(1, 2 * mm),
        _kv_table([(k.replace("_", " ").title(), _safe(v)) for k, v in activity.items()]),
        Spacer(1, 6 * mm),
        _section_title("Submitted consultations", styles),
        Spacer(1, 2 * mm),
        _ballot_table(bundle.get("submittedConsultations") or []),
        Spacer(1, 6 * mm),
        _section_title("Submitted polls", styles),
        Spacer(1, 2 * mm),
        _ballot_table(bundle.get("submittedPolls") or []),
        Spacer(1, 6 * mm),
        _section_title("Privacy & notifications", styles),
        Spacer(1, 2 * mm),
        _kv_table(
            [
                (k.replace("_", " ").title(), _safe(v))
                for k, v in (privacy.get("privacyConsent") or {}).items()
            ]
            + [
                (f"Notification: {k}", _safe(v))
                for k, v in (privacy.get("notificationPreferences") or {}).items()
            ]
        ),
    ]

    doc.build(story)
    return buffer.getvalue()
