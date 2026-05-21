"""Split logic/adminCore.py into focused modules."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "logic"
lines = (ROOT / "adminCore.py").read_text(encoding="utf-8").splitlines(keepends=True)

HEADER = '''"""Admin API — {title}."""
from io import BytesIO
import base64

from flask import request
from flask_restful import Resource
from PIL import Image

from logic.db import DB
from logic.jwt_auth import admin_token_required as token_required
from logic.s3_storage import public_object_url, s3_bucket_name, upload_file_to_s3

'''


def write_module(name: str, title: str, ranges: list[tuple[int, int]]):
    body = ""
    for start, end in ranges:
        body += "".join(lines[start - 1 : end])
    (ROOT / name).write_text(HEADER.format(title=title) + body, encoding="utf-8")
    print(f"wrote {name}")


write_module(
    "admin_figures.py",
    "public figures",
    [(18, 57), (108, 124), (211, 293), (338, 357), (431, 528)],
)
write_module(
    "admin_questions.py",
    "consultations",
    [(58, 91), (126, 209), (363, 386)],
)
write_module(
    "admin_moderation.py",
    "users, suggestions, complaints",
    [(93, 106), (295, 336), (388, 429)],
)
write_module("admin_surveys.py", "surveys", [(530, 685)])
