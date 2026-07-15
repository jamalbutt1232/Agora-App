"""Import institutional politicians/public figures from Excel + image folder.

Politician and Public Figure are the same citizen-facing entity (`publicFigure`).
Rows become verified catalog figures without creating politicianAccount logins.
"""
from __future__ import annotations

import csv
import json
import re
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

_MISSING_PHOTO_SENTINELS = frozenset({"", "0", "8888", "none", "null", "n/a", "-"})

_PROFESSION_TERRITORY: dict[str, str] = {
    "deputato": "national",
    "senatore": "national",
    "europarlamentare": "national",
    "presidente di regione": "region",
    "presidente di provincia": "province",
    "sindaco metropolitano": "municipality",
    "sindaco": "municipality",
}

_PFNAME_MAX = 90
_DESIGNATION_MAX = 100
_ORG_MAX = 200
_TERRITORY_LABEL_MAX = 200


@dataclass
class FigureRow:
    excel_row: int
    nome: str
    luogo: str
    professione: str
    comune: str
    foto: str
    image_path: str | None = None
    image_status: str = "pending"  # matched | missing | placeholder | skipped
    city_id: int | None = None
    city_status: str = "unmapped"  # mapped | unmapped | invalid
    territory_type: str = "national"
    territory_label: str = ""
    organization: str = ""
    warnings: list[str] = field(default_factory=list)
    error: str | None = None
    figure_id: int | None = None
    picture_url: str | None = None
    import_status: str = "pending"  # pending | imported | failed | dry_run


@dataclass
class ImportReport:
    started_at: str
    finished_at: str | None = None
    mode: str = "dry_run"
    xlsx_path: str = ""
    images_dir: str = ""
    rows_read: int = 0
    rows_valid: int = 0
    rows_imported: int = 0
    rows_failed: int = 0
    images_matched: int = 0
    images_missing: int = 0
    images_uploaded: int = 0
    city_mapped: int = 0
    city_unmapped: int = 0
    deleted_public_figures: int = 0
    deleted_politician_accounts: int = 0
    unlinked_accounts: int = 0
    orphan_images: list[str] = field(default_factory=list)
    rows: list[dict[str, Any]] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)


def _clip(value: str, max_len: int) -> tuple[str, bool]:
    text = (value or "").strip()
    if len(text) <= max_len:
        return text, False
    return text[:max_len].rstrip(), True


def normalize_foto_ref(raw: Any) -> str:
    if raw is None:
        return ""
    if isinstance(raw, float) and raw.is_integer():
        return str(int(raw))
    if isinstance(raw, int):
        return str(raw)
    text = str(raw).strip()
    if text.endswith(".0") and text[:-2].isdigit():
        return text[:-2]
    return text


def resolve_image_path(images_dir: Path, foto_ref: str) -> tuple[Path | None, str]:
    """Match Excel Foto value to a file like `12.jpg` / `12.jpeg` / `12.png`."""
    key = normalize_foto_ref(foto_ref).lower()
    if key in _MISSING_PHOTO_SENTINELS:
        return None, "placeholder"

    candidates = [
        images_dir / f"{normalize_foto_ref(foto_ref)}.jpg",
        images_dir / f"{normalize_foto_ref(foto_ref)}.jpeg",
        images_dir / f"{normalize_foto_ref(foto_ref)}.png",
        images_dir / f"{normalize_foto_ref(foto_ref)}.webp",
    ]
    # Case-insensitive scan fallback
    for path in candidates:
        if path.is_file():
            return path, "matched"

    needle = normalize_foto_ref(foto_ref).lower()
    for path in images_dir.iterdir():
        if not path.is_file():
            continue
        if path.stem.lower() == needle and path.suffix.lower().lstrip(".") in {
            "jpg",
            "jpeg",
            "png",
            "webp",
        }:
            return path, "matched"
    return None, "missing"


def territory_type_for_profession(professione: str) -> str:
    key = (professione or "").strip().lower()
    return _PROFESSION_TERRITORY.get(key, "national")


def map_comune_to_city_id(
    cursor,
    comune: str,
) -> tuple[int | None, str, list[str]]:
    """
    Best-effort city match. Never rejects the row when mapping fails.

    Italian electoral labels (e.g. `SICILIA 1 - P01`) usually will not match
    `city.cityName`; those stay unmapped with cityID left NULL.
    """
    warnings: list[str] = []
    label = (comune or "").strip()
    if not label:
        return None, "unmapped", warnings

    # Exact match
    cursor.execute(
        """
        SELECT cityID, cityName FROM city
        WHERE LOWER(TRIM(cityName)) = LOWER(%(name)s)
        LIMIT 1
        """,
        {"name": label},
    )
    row = cursor.fetchone()
    if row:
        return int(row["cityID"]), "mapped", warnings

    # Strip electoral suffixes: "PALERMO - P01" → try "PALERMO"
    simplified = re.split(r"\s*-\s*", label, maxsplit=1)[0].strip()
    simplified = re.sub(r"\s+\d+\s*$", "", simplified).strip()
    if simplified and simplified.lower() != label.lower():
        cursor.execute(
            """
            SELECT cityID, cityName FROM city
            WHERE LOWER(TRIM(cityName)) = LOWER(%(name)s)
            LIMIT 1
            """,
            {"name": simplified},
        )
        row = cursor.fetchone()
        if row:
            warnings.append(f"Comune mapped via simplified label '{simplified}'")
            return int(row["cityID"]), "mapped", warnings

    warnings.append(f"Comune '{label}' could not be mapped to city.cityName")
    return None, "unmapped", warnings


def parse_xlsx(xlsx_path: Path, images_dir: Path) -> tuple[list[FigureRow], list[str]]:
    try:
        import openpyxl
    except ImportError as exc:
        raise RuntimeError(
            "openpyxl is required. Install with: pip install openpyxl"
        ) from exc

    if not xlsx_path.is_file():
        raise FileNotFoundError(f"Excel file not found: {xlsx_path}")
    if not images_dir.is_dir():
        raise FileNotFoundError(f"Images folder not found: {images_dir}")

    wb = openpyxl.load_workbook(xlsx_path, read_only=True, data_only=True)
    try:
        ws = wb.active
        rows_iter = ws.iter_rows(values_only=True)
        header = next(rows_iter, None)
        if not header:
            raise RuntimeError("Excel sheet is empty")

        hdr = {
            str(h).strip().lower(): idx
            for idx, h in enumerate(header)
            if h is not None and str(h).strip()
        }
        required = ("nome", "professione", "foto")
        for col in required:
            if col not in hdr:
                raise RuntimeError(f"Excel missing required column: {col}")

        figures: list[FigureRow] = []
        for excel_row, raw in enumerate(rows_iter, start=2):
            if raw is None or all(c is None or str(c).strip() == "" for c in raw):
                continue

            def cell(name: str, default: str = "") -> str:
                idx = hdr.get(name)
                if idx is None or idx >= len(raw) or raw[idx] is None:
                    return default
                return str(raw[idx]).strip()

            nome = cell("nome")
            professione = cell("professione")
            luogo = cell("luogo")
            comune = cell("comune")
            foto_idx = hdr["foto"]
            foto_raw = raw[foto_idx] if foto_idx < len(raw) else None
            foto = normalize_foto_ref(foto_raw)

            fig = FigureRow(
                excel_row=excel_row,
                nome=nome,
                luogo=luogo,
                professione=professione,
                comune=comune,
                foto=foto,
            )

            if not nome:
                fig.error = "missing Nome"
                figures.append(fig)
                continue
            if not professione:
                fig.error = "missing Professione"
                figures.append(fig)
                continue

            name, clipped = _clip(nome, _PFNAME_MAX)
            if clipped:
                fig.warnings.append(f"Nome truncated to {_PFNAME_MAX} chars")
            fig.nome = name

            des, clipped = _clip(professione, _DESIGNATION_MAX)
            if clipped:
                fig.warnings.append(f"Professione truncated to {_DESIGNATION_MAX} chars")
            fig.professione = des

            fig.territory_type = territory_type_for_profession(fig.professione)
            territory_src = comune or luogo or fig.professione
            tl, clipped = _clip(territory_src, _TERRITORY_LABEL_MAX)
            if clipped:
                fig.warnings.append(
                    f"territoryLabel truncated to {_TERRITORY_LABEL_MAX} chars"
                )
            fig.territory_label = tl

            org_src = luogo or fig.professione
            org, clipped = _clip(org_src, _ORG_MAX)
            if clipped:
                fig.warnings.append(f"organization truncated to {_ORG_MAX} chars")
            fig.organization = org

            image_path, image_status = resolve_image_path(images_dir, foto)
            fig.image_path = str(image_path) if image_path else None
            fig.image_status = image_status
            if image_status == "missing":
                fig.warnings.append(f"No image file for Foto='{foto}'")
            elif image_status == "placeholder":
                fig.warnings.append(f"Foto='{foto}' treated as missing placeholder")

            figures.append(fig)

        image_stems = {
            p.stem
            for p in images_dir.iterdir()
            if p.is_file() and p.suffix.lower().lstrip(".") in {"jpg", "jpeg", "png", "webp"}
        }
        used = {
            Path(f.image_path).stem
            for f in figures
            if f.image_path
        }
        orphans = sorted(image_stems - used, key=lambda x: int(x) if x.isdigit() else x)
        return figures, orphans
    finally:
        wb.close()


def clear_existing_figures(
    cursor,
    *,
    purge_accounts: bool,
) -> tuple[int, int, int]:
    """
    Safely remove previous publicFigure catalog rows.

    Always breaks figure↔account links first.
    Cascades delete votes/favourites/complaints for figures.
    """
    cursor.execute("SELECT COUNT(*) AS n FROM publicFigure")
    figure_count = int(cursor.fetchone()["n"])
    cursor.execute("SELECT COUNT(*) AS n FROM politicianAccount")
    account_count = int(cursor.fetchone()["n"])

    cursor.execute("UPDATE politicianAccount SET figureID = NULL WHERE figureID IS NOT NULL")
    unlinked = cursor.rowcount if cursor.rowcount and cursor.rowcount > 0 else 0
    cursor.execute("UPDATE publicFigure SET politicianID = NULL WHERE politicianID IS NOT NULL")

    cursor.execute("DELETE FROM publicFigure")
    deleted_figures = cursor.rowcount if cursor.rowcount and cursor.rowcount > 0 else figure_count

    deleted_accounts = 0
    if purge_accounts:
        cursor.execute("DELETE FROM politicianAccount")
        deleted_accounts = (
            cursor.rowcount if cursor.rowcount and cursor.rowcount > 0 else account_count
        )

    return deleted_figures, deleted_accounts, unlinked


def insert_figure(
    cursor,
    fig: FigureRow,
    *,
    picture_url: str | None,
) -> int:
    cursor.execute(
        """
        INSERT INTO publicFigure (
            PFname, picture, designation, organization, territoryType, territoryLabel,
            cityID, isVerified, politicianID
        ) VALUES (
            %(name)s, %(picture)s, %(role)s, %(org)s, %(tt)s, %(tl)s,
            %(city)s, 1, NULL
        )
        """,
        {
            "name": fig.nome,
            "picture": picture_url,
            "role": fig.professione,
            "org": fig.organization or None,
            "tt": fig.territory_type,
            "tl": fig.territory_label or None,
            "city": fig.city_id,
        },
    )
    return int(cursor.lastrowid)


def write_report(report: ImportReport, out_dir: Path) -> tuple[Path, Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    json_path = out_dir / f"figure_istituzionali_import_{stamp}.json"
    csv_path = out_dir / f"figure_istituzionali_import_{stamp}.csv"

    payload = asdict(report)
    json_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")

    fieldnames = [
        "excel_row",
        "nome",
        "professione",
        "comune",
        "foto",
        "image_status",
        "city_id",
        "city_status",
        "territory_type",
        "territory_label",
        "figure_id",
        "picture_url",
        "import_status",
        "warnings",
        "error",
    ]
    with csv_path.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames, extrasaction="ignore")
        writer.writeheader()
        for row in report.rows:
            writer.writerow(
                {
                    **row,
                    "warnings": "; ".join(row.get("warnings") or []),
                }
            )
    return json_path, csv_path
