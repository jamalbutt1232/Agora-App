"""Unit tests for institutional figure Excel import helpers."""
from __future__ import annotations

from pathlib import Path

import openpyxl
import pytest

from logic.figure_istituzionali_import import (
    normalize_foto_ref,
    parse_xlsx,
    resolve_image_path,
    territory_type_for_profession,
)


def test_normalize_foto_ref_handles_excel_numbers() -> None:
    assert normalize_foto_ref(1) == "1"
    assert normalize_foto_ref(1.0) == "1"
    assert normalize_foto_ref("12") == "12"
    assert normalize_foto_ref("12.0") == "12"


def test_territory_type_for_profession() -> None:
    assert territory_type_for_profession("Deputato") == "national"
    assert territory_type_for_profession("Presidente di Regione") == "region"
    assert territory_type_for_profession("Presidente di Provincia") == "province"
    assert territory_type_for_profession("Sindaco metropolitano") == "municipality"
    assert territory_type_for_profession("Unknown Role") == "national"


def test_resolve_image_path(tmp_path: Path) -> None:
    img = tmp_path / "7.jpg"
    img.write_bytes(b"fake")
    path, status = resolve_image_path(tmp_path, "7")
    assert status == "matched"
    assert path == img

    path, status = resolve_image_path(tmp_path, "8888")
    assert status == "placeholder"
    assert path is None

    path, status = resolve_image_path(tmp_path, "999")
    assert status == "missing"
    assert path is None


def test_parse_xlsx_accepts_blank_comune(tmp_path: Path) -> None:
    xlsx = tmp_path / "figures.xlsx"
    images = tmp_path / "foto"
    images.mkdir()
    (images / "1.jpg").write_bytes(b"img")

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(["Nome", "Luogo", "Professione", "Comune", "Foto"])
    ws.append(["Davide Aiello", None, "Deputato", None, 1])
    ws.append(["No Photo", "", "Senatore", "SICILIA 1 - P01", 8888])
    wb.save(xlsx)

    figures, orphans = parse_xlsx(xlsx, images)
    assert len(figures) == 2
    assert figures[0].error is None
    assert figures[0].image_status == "matched"
    assert figures[0].city_status == "unmapped"
    assert figures[1].image_status == "placeholder"
    assert figures[1].error is None
    assert orphans == []
