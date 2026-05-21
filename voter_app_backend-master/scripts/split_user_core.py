"""One-off helper to split logic/userCore.py into focused modules."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "logic"
lines = (ROOT / "userCore.py").read_text(encoding="utf-8").splitlines(keepends=True)

HEADER = '''"""Citizen user API — {title}."""
from io import BytesIO
import base64

from flask import request
from flask_restful import Resource
from PIL import Image

from logic.db import DB
from logic.jwt_auth import token_required, verify_ownership
{extra}
'''


def write_module(name: str, title: str, ranges: list[tuple[int, int]], extra: str = ""):
    body = ""
    for start, end in ranges:
        body += "".join(lines[start - 1 : end])
    hdr = HEADER.format(title=title, extra=extra)
    (ROOT / name).write_text(hdr + body, encoding="utf-8")
    print(f"wrote {name}")


write_module("user_figures.py", "public figures", [(25, 251), (382, 677)])
write_module(
    "user_engagement.py",
    "suggestions, complaints, stats",
    [(253, 379)],
    extra="from logic.s3_storage import public_object_url, s3_bucket_name, upload_file_to_s3\n",
)
write_module("user_profile.py", "profile", [(678, 709)])
write_module(
    "user_surveys.py",
    "surveys and subscriptions",
    [(711, 922)],
    extra="""import stripe
from logic.app_config import stripe_secret_key
from logic.s3_storage import public_object_url, s3_bucket_name, upload_file_to_s3

_sk = stripe_secret_key()
if _sk:
    stripe.api_key = _sk
""",
)
