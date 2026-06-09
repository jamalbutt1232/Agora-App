#!/usr/bin/env python3
import re
from pathlib import Path

logic = Path(__file__).resolve().parents[1] / "logic"
patterns = [
    re.compile(r",\s*['\"]exception['\"]\s*:\s*str\(\w+\)"),
    re.compile(r",\s*['\"]exception['\"]\s*:\s*['\"][^'\"]*['\"]"),
    re.compile(r"['\"]exception['\"]\s*:\s*str\(\w+\)\s*,\s*"),
    re.compile(r"['\"]exception['\"]\s*:\s*['\"][^'\"]*['\"]\s*,\s*"),
]

for path in sorted(logic.glob("*.py")):
    if path.name == "sql_errors.py":
        continue
    text = path.read_text(encoding="utf-8")
    orig = text
    for p in patterns:
        text = p.sub("", text)
    if text != orig:
        path.write_text(text, encoding="utf-8")
        print("updated", path.name)
