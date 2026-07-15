"""
Replace publicFigure (Politician/Public Figure) catalog from figure_istituzionali.xlsx.

Usage (from voter_app_backend-master):

  # Preview only
  python scripts/import_figure_istituzionali.py --dry-run

  # Apply: delete previous figures, upload images, insert new rows
  python scripts/import_figure_istituzionali.py --execute --confirm-replace

  # Also delete politicianAccount rows (portal applications)
  python scripts/import_figure_istituzionali.py --execute --confirm-replace --purge-accounts

Defaults point at the Downloads package:
  C:\\Users\\Ai Growth Solutions\\Downloads\\figure_istituzionali\\
"""
from __future__ import annotations

import argparse
import sys
import traceback
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from dotenv import load_dotenv

load_dotenv(ROOT / ".env")

DEFAULT_XLSX = Path(
    r"C:\Users\Ai Growth Solutions\Downloads\figure_istituzionali\figure_istituzionali.xlsx"
)
DEFAULT_IMAGES = Path(
    r"C:\Users\Ai Growth Solutions\Downloads\figure_istituzionali\foto"
)


def _build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        description="Import institutional politicians/public figures from Excel + images"
    )
    p.add_argument("--xlsx", type=Path, default=DEFAULT_XLSX)
    p.add_argument("--images-dir", type=Path, default=DEFAULT_IMAGES)
    p.add_argument(
        "--report-dir",
        type=Path,
        default=ROOT / "reports",
        help="Directory for JSON/CSV import reports",
    )
    p.add_argument(
        "--dry-run",
        action="store_true",
        help="Parse + validate only (default when --execute is omitted)",
    )
    p.add_argument(
        "--execute",
        action="store_true",
        help="Write DB + upload images",
    )
    p.add_argument(
        "--confirm-replace",
        action="store_true",
        help="Required with --execute to delete existing publicFigure rows",
    )
    p.add_argument(
        "--purge-accounts",
        action="store_true",
        help="Also DELETE politicianAccount rows (portal signups). Default only unlinks.",
    )
    p.add_argument(
        "--skip-uploads",
        action="store_true",
        help="Insert DB rows without uploading images (picture left NULL)",
    )
    p.add_argument(
        "--limit",
        type=int,
        default=0,
        help="Process only the first N valid rows (0 = all)",
    )
    return p


def main(argv: list[str] | None = None) -> int:
    args = _build_parser().parse_args(argv)
    execute = bool(args.execute)
    if not execute:
        args.dry_run = True

    if execute and not args.confirm_replace:
        print(
            "Refusing to run --execute without --confirm-replace "
            "(this deletes existing publicFigure rows)."
        )
        return 2

    from dataclasses import asdict

    from logic.figure_istituzionali_import import (
        ImportReport,
        clear_existing_figures,
        insert_figure,
        map_comune_to_city_id,
        parse_xlsx,
        write_report,
    )
    from logic.r2_uploads import R2UploadError, r2_configured, upload_local_image_file

    report = ImportReport(
        started_at=datetime.now(timezone.utc).isoformat(),
        mode="execute" if execute else "dry_run",
        xlsx_path=str(args.xlsx),
        images_dir=str(args.images_dir),
    )

    try:
        figures, orphans = parse_xlsx(args.xlsx, args.images_dir)
    except Exception as exc:
        print(f"ERROR: failed to parse package: {exc}")
        traceback.print_exc()
        return 1

    report.orphan_images = orphans
    report.rows_read = len(figures)

    if args.limit and args.limit > 0:
        valid_idxs = [i for i, f in enumerate(figures) if not f.error]
        keep = set(valid_idxs[: args.limit])
        for i, fig in enumerate(figures):
            if fig.error:
                continue
            if i not in keep:
                fig.import_status = "skipped_limit"
                fig.warnings.append(f"Skipped by --limit={args.limit}")

    from main import app

    with app.app_context():
        from logic.db import DB

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            if execute:
                deleted_f, deleted_a, unlinked = clear_existing_figures(
                    cursor, purge_accounts=args.purge_accounts
                )
                report.deleted_public_figures = deleted_f
                report.deleted_politician_accounts = deleted_a
                report.unlinked_accounts = unlinked
                conn.commit()
                print(
                    f"Cleared catalog: publicFigure={deleted_f}, "
                    f"accounts_deleted={deleted_a}, accounts_unlinked={unlinked}",
                    flush=True,
                )

            for fig in figures:
                if fig.error:
                    fig.import_status = "failed"
                    report.rows_failed += 1
                    report.rows.append(asdict(fig))
                    continue
                if fig.import_status == "skipped_limit":
                    report.rows.append(asdict(fig))
                    continue

                report.rows_valid += 1
                try:
                    city_id, city_status, city_warnings = map_comune_to_city_id(
                        cursor, fig.comune
                    )
                    fig.city_id = city_id
                    fig.city_status = city_status
                    fig.warnings.extend(city_warnings)
                    if city_status == "mapped":
                        report.city_mapped += 1
                    else:
                        report.city_unmapped += 1

                    if fig.image_status == "matched":
                        report.images_matched += 1
                    else:
                        report.images_missing += 1

                    picture_url = None
                    if execute and not args.skip_uploads and fig.image_path:
                        if not r2_configured():
                            raise RuntimeError(
                                "R2 is not configured; set R2_* in .env or use --skip-uploads"
                            )
                        uploaded = upload_local_image_file(fig.image_path, folder="politicians")
                        picture_url = uploaded["publicUrl"]
                        report.images_uploaded += 1
                    elif fig.image_path and (args.skip_uploads or not execute):
                        picture_url = None

                    fig.picture_url = picture_url

                    if execute:
                        fig.figure_id = insert_figure(cursor, fig, picture_url=picture_url)
                        fig.import_status = "imported"
                        report.rows_imported += 1
                        if report.rows_imported % 25 == 0:
                            conn.commit()
                            print(
                                f"… imported {report.rows_imported} figures "
                                f"(uploaded {report.images_uploaded})",
                                flush=True,
                            )
                    else:
                        fig.import_status = "dry_run"

                except (R2UploadError, Exception) as exc:
                    fig.error = str(exc)
                    fig.import_status = "failed"
                    report.rows_failed += 1
                    report.errors.append(
                        f"row {fig.excel_row} ({fig.nome}): {exc}"
                    )
                    print(f"FAIL row {fig.excel_row} {fig.nome}: {exc}", flush=True)

                report.rows.append(asdict(fig))

            if execute:
                conn.commit()
                print("Commit complete.", flush=True)
        except Exception as exc:
            try:
                conn.rollback()
            except Exception:
                pass
            report.errors.append(str(exc))
            print(f"ERROR: import aborted: {exc}", flush=True)
            traceback.print_exc()
            report.finished_at = datetime.now(timezone.utc).isoformat()
            json_path, csv_path = write_report(report, args.report_dir)
            print(f"Partial report: {json_path}", flush=True)
            print(f"Partial CSV:    {csv_path}", flush=True)
            return 1
        finally:
            try:
                cursor.close()
            except Exception:
                pass
            conn.close()

    report.finished_at = datetime.now(timezone.utc).isoformat()
    json_path, csv_path = write_report(report, args.report_dir)

    print("\n=== Import summary ===")
    print(f"mode:                {report.mode}")
    print(f"rows_read:           {report.rows_read}")
    print(f"rows_valid:          {report.rows_valid}")
    print(f"rows_imported:       {report.rows_imported}")
    print(f"rows_failed:         {report.rows_failed}")
    print(f"images_matched:      {report.images_matched}")
    print(f"images_missing:      {report.images_missing}")
    print(f"images_uploaded:     {report.images_uploaded}")
    print(f"city_mapped:         {report.city_mapped}")
    print(f"city_unmapped:       {report.city_unmapped}")
    print(f"orphan_images:       {len(report.orphan_images)}")
    print(f"deleted_figures:     {report.deleted_public_figures}")
    print(f"deleted_accounts:    {report.deleted_politician_accounts}")
    print(f"report_json:         {json_path}")
    print(f"report_csv:          {csv_path}")
    if report.errors:
        print(f"errors ({len(report.errors)}):")
        for err in report.errors[:20]:
            print(f"  - {err}")
    return 0 if report.rows_failed == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
