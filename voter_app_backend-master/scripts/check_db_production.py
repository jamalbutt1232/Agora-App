"""One-off production readiness DB check (read-only)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from dotenv import load_dotenv

load_dotenv()

from main import app

TABLES = [
    "province",
    "city",
    "publicFigure",
    "questionPoll",
    "survey",
    "users",
]


def main() -> int:
    with app.app_context():
        from logic.db import DB

        conn = DB.connection.get_connection()
        cur = conn.cursor(dictionary=True)
        try:
            cur.execute("SELECT 1 AS ok")
            cur.fetchone()
            print("mysql_connection: OK")
            for table in TABLES:
                cur.execute(f"SELECT COUNT(*) AS c FROM {table}")
                print(f"{table}: {cur.fetchone()['c']}")
            cur.execute(
                "SELECT COUNT(*) AS c FROM questionPoll WHERE isActive = 1"
            )
            print(f"questionPoll_active: {cur.fetchone()['c']}")
            cur.execute(
                """
                SELECT COLUMN_NAME FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE()
                  AND TABLE_NAME = 'users'
                  AND COLUMN_NAME IN ('googleID', 'authProvider', 'picture')
                """
            )
            cols = {r["COLUMN_NAME"] for r in cur.fetchall()}
            for col in ("googleID", "authProvider", "picture"):
                print(f"users.{col}: {'OK' if col in cols else 'MISSING'}")
            return 0
        except Exception as e:
            print("mysql_connection: FAIL", repr(e))
            return 1
        finally:
            conn.close()


if __name__ == "__main__":
    raise SystemExit(main())
