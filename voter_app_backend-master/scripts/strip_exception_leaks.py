#!/usr/bin/env python3
"""Remove client-facing exception fields and add server-side logging."""
from __future__ import annotations

import re
from pathlib import Path

LOGIC = Path(__file__).resolve().parents[1] / "logic"

_STRIP = [
    re.compile(r""",\s*['"]exception['"]\s*:\s*str\(\w+\)"""),
    re.compile(r""",\s*['"]exception['"]\s*:\s*['"][^'"]*['"]"""),
    re.compile(r"""['"]exception['"]\s*:\s*str\(\w+\)\s*,\s*"""),
    re.compile(r"""['"]exception['"]\s*:\s*['"][^'"]*['"]\s*,\s*"""),
]

_EXCEPT_BLOCK = re.compile(
    r"(?P<indent>[ \t]*)except\s+(?P<exc>[^:]+):\n"
    r"(?P<body>(?:\1[ \t]+.+\n)*?)"
    r"(?P=indent)[ \t]+return\s+\{(?P<ret>[^}]+)\},\s*(?P<status>\d+)",
    re.MULTILINE,
)


def _ensure_import(text: str) -> str:
    if "log_handler_error" in text:
        return text
    if "from logic.sql_errors import" in text:
        return text.replace(
            "from logic.sql_errors import",
            "from logic.sql_errors import log_handler_error,",
            1,
        )
    lines = text.splitlines(keepends=True)
    insert_at = 0
    for i, line in enumerate(lines):
        if line.startswith("from logic.") or line.startswith("import "):
            insert_at = i + 1
    lines.insert(insert_at, "from logic.sql_errors import log_handler_error\n")
    return "".join(lines)


def _process_file(path: Path) -> bool:
    text = path.read_text(encoding="utf-8")
    original = text
    for pattern in _STRIP:
        text = pattern.sub("", text)

    changed = text != original
    new_text = []
    last = 0
    for match in _EXCEPT_BLOCK.finditer(text):
        new_text.append(text[last : match.start()])
        indent = match.group("indent")
        exc = match.group("exc").strip()
        body = match.group("body")
        ret = match.group("ret")
        status = match.group("status")

        var_match = re.search(r"\bas\s+(\w+)\s*$", exc)
        exc_var = var_match.group(1) if var_match else "exc"

        if (
            "log_handler_error" not in body
            and "sql_error_response" not in body
            and "logger." not in body
            and "'error'" in ret
            or '"error"' in ret
        ):
            body = f"{body}{indent}    log_handler_error({exc_var})\n"
            changed = True
            if "log_handler_error" not in text:
                text = _ensure_import(text)
                changed = True

        block = (
            f"{indent}except {exc}:\n"
            f"{body}"
            f"{indent}return {{{ret}}}, {status}"
        )
        new_text.append(block)
        last = match.end()

    if last:
        text = "".join(new_text) + text[last:]
        changed = True

    if "log_handler_error" in text and "from logic.sql_errors import" not in text:
        text = _ensure_import(text)
        changed = True

    if changed:
        path.write_text(text, encoding="utf-8")
    return changed


def main() -> None:
    for path in sorted(LOGIC.glob("*.py")):
        if path.name == "sql_errors.py":
            continue
        if _process_file(path):
            print(f"updated {path.name}")


if __name__ == "__main__":
    main()
