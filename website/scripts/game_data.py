"""Shared input validation for local Games dataset exports."""
import hashlib
import json
import re
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTURE = ROOT / "staging-assets" / "scripture"


def require(condition, problem):
    if not condition:
        raise ValueError(problem)


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def checked(path, expected):
    raw = path.read_bytes()
    require(digest(raw) == expected, f"Unexpected revision of {path.name}")
    return json.loads(raw)


def kjv_reader():
    return scripture_reader("kjv")


def scripture_reader(edition_id):
    editions = json.loads((SCRIPTURE / "index.json").read_bytes())["editions"]
    edition = next(e for e in editions if e["id"] == edition_id)
    books = checked(SCRIPTURE / edition_id / edition["revision"] / "manifest.json",
                    edition["manifestSha256"])["books"]

    @lru_cache(maxsize=None)
    def chapter(code, number):
        entry = books[code]["chapters"][number - 1]
        data = checked(SCRIPTURE.parent / entry["path"], entry["sha256"])
        require((data["edition"], data["book"], data["chapter"]) == (edition_id, code, number),
                f"Wrong {edition_id.upper()} chapter for {code} {number}")
        return {int(label): verse["text"] for verse in data["verses"] for label in verse["covers"]}

    def passage(ref):
        match = re.fullmatch(r"([A-Z0-9]{3}) (\d+):(\d+)(?:-(\d+))?", ref)
        require(match, f"Invalid reference {ref}")
        code, number, start, end = match.groups()
        verses = chapter(code, int(number))
        span = range(int(start), int(end or start) + 1)
        require(span and all(verses.get(n, "").strip() for n in span), f"Missing {edition_id.upper()} text at {ref}")
        return " ".join(verses[n] for n in span)

    return books, passage
