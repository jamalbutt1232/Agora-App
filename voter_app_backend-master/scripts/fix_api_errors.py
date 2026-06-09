#!/usr/bin/env python3
"""Strip client exception leaks and add server-side logging in except blocks."""
from __future__ import annotations

import re
from pathlib import Path

LOGIC = Path(__file__).resolve().parents[1] / "logic"
SKIP = {"sql_errors.py"}

STRIP = [
    re.compile(r",\s*['\"]exception['\"]\s*:\s*str\(\w+\)"),
    re.compile(r",\s*['\"]exception['\"]\s*:\s*['\"][^'\"]*['\"]"),
    re.compile(r"['\"]exception['\"]\s*:\s*str\(\w+\)\s*,\s*"),
    re.compile(r"['\"]exception['\"]\s*:\s*['\"][^'\"]*['\"]\s*,\s*"),
]

EXCEPT_AS = re.compile(r"^(\s*)except\s+.+\s+as\s+(\w+)\s*:\s*$")


def _strip(text: str) -> str:
    for pattern in STRIP:
        text = pattern.sub("", text)
    return text


def _ensure_import(text: str) -> str:
    if "from logic.sql_errors import" in text:
        if "log_handler_error" not in text:
            text = text.replace(
                "from logic.sql_errors import",
                "from logic.sql_errors import log_handler_error, ",
                1,
            )
        return text
    if "log_handler_error" not in text:
        return text
    lines = text.splitlines(keepends=True)
    insert = 0
    for i, line in enumerate(lines):
        if line.startswith(("import ", "from ")):
            insert = i + 1
    lines.insert(insert, "from logic.sql_errors import log_handler_error\n")
    return "".join(lines)


def _add_logging(text: str) -> str:
    lines = text.splitlines(keepends=True)
    out: list[str] = []
    i = 0
    while i < len(lines):
        line = lines[i]
        match = EXCEPT_AS.match(line.rstrip("\n"))
        if not match:
            out.append(line)
            i += 1
            continue

        indent, var = match.groups()
        out.append(line)
        i += 1
        logged = False
        while i < len(lines):
            cur = lines[i]
            stripped = cur.rstrip("\n")
            if stripped and not stripped.startswith(indent + " ") and stripped != indent:
                break
            if any(
                token in cur
                for token in (
                    "log_handler_error(",
                    "sql_error_response(",
                    "invalid_post_response(",
                    "invalid_request_response(",
                    "logger.exception(",
                    "logger.error(",
                )
            ):
                logged = True
            if "return " in cur and ("'error'" in cur or '"error"' in cur):
                if not logged:
                    out.append(f"{indent}    log_handler_error({var})\n")
                    logged = True
            out.append(cur)
            i += 1
    return "".join(out)


def process(path: Path) -> bool:
    original = path.read_text(encoding="utf-8")
    updated = _add_logging(_strip(original))
    updated = _ensure_import(updated)
    if updated != original:
        path.write_text(updated, encoding="utf-8")
        return True
    return False


def main() -> None:
    for path in sorted(LOGIC.glob("*.py")):
        if path.name in SKIP:
            continue
        if process(path):
            print("updated", path.name)


if __name__ == "__main__":
    main()
