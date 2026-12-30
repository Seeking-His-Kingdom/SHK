"""Validate the combined Trivia bank and optionally write the local Games preview.

python scripts/export-game-trivia.py <planning-directory> [--write | --check]
Only the extra questions are written. Review records stay in the planning folder.
"""
import argparse
import json
import re
from pathlib import Path
from zipfile import ZipFile

from game_data import ROOT, SCRIPTURE, checked, compact, digest, kjv_reader, require

BANK = "SHK_TRIVIA_QUESTION_BANK.json"
ADDITIONS = "Trivia-AI-240.json"
OUTPUT = ROOT / "local-preview" / "trivia-extra.v1.json"


def additions(planning):
    folder = planning / "Dataset Expansion"
    review = json.loads((folder / "Game-Content-Review.json").read_bytes())
    records = {r["key"]: r for r in review["records"] if r["key"].startswith("trivia/")}
    base = json.loads((SCRIPTURE / "curated" / "trivia.v1.json").read_bytes())
    revision = base["metadata"]["sources"]["trivia"]["sha256"]
    require(revision == review["sources"][BANK], "Trivia snapshot and review records disagree")
    original = checked(planning / BANK, revision)
    with ZipFile(folder / "Drafts" / "SHK-Expansion-Review.zip") as archive:
        raw = archive.read(ADDITIONS)
    require(digest(raw) == review["sources"][ADDITIONS], "Unexpected Trivia expansion revision")
    extra = json.loads(raw)
    require(not extra["hold"] and len(extra["ai"]) == 240, "Recheck expansion selection and holds")
    require(base["ai"] == original["ai"] and
            [q["id"] for q in base["templates"]] == [q["id"] for q in original["templates"]],
            "Local review requires the matching complete base bank")

    def verify(item, source, kind):
        key = f"trivia/{item['id']}/{kind}"
        record = records.pop(key)
        require(record["source"] == source and record["contentSha256"] == digest(compact(item)),
                f"Review record mismatch for {key}")
        if kind == "question":
            require(item["origin"] == "AI" and item["review"] == "pending"
                    and record["category"] == "ai_unreviewed", f"Review status changed for {key}")

    for recipe in original["templates"]:
        verify(recipe, BANK, "recipe")
    for question in original["ai"]:
        verify(question, BANK, "question")
    for question in extra["ai"]:
        verify(question, ADDITIONS, "question")
        require(question["format"] == "Multiple choice" and len(question["choices"]) == 4,
                f"Recheck expanded format for {question['id']}")
    require(not records, "Unmatched Trivia review records")

    books, passage = kjv_reader()
    codes = {book["name"]: code for code, book in books.items()}
    codes["Psalm"] = codes["Psalms"]
    pool = base["templates"] + base["ai"] + extra["ai"]
    prompts, refs, ids = set(), set(), set()
    for q in pool:
        key = q["id"]
        prompt = " ".join(re.findall(r"\w+", q["prompt"].casefold()))
        require(key not in ids and prompt and prompt not in prompts, f"Duplicate or empty question {key}")
        ids.add(key)
        prompts.add(prompt)
        choices = {c["id"] for c in q["choices"]}
        labels = {c["label"].strip().casefold() for c in q["choices"]}
        require(len(choices) == len(labels) == len(q["choices"]) and "" not in labels
                and len(q["answers"]) == len(set(q["answers"])) == (2 if q["format"] == "Select multiple" else 1)
                and set(q["answers"]) < choices, f"Invalid choices or key for {key}")
        require(q["edition"] == "KJV" and q["explanation"].strip(), f"Missing context for {key}")
        book, span = q["source"].rsplit(" ", 1)
        ref = codes[book] + " " + span.replace("\u2013", "-")
        passage(ref)
        refs.add(ref)

    # Only gameplay fields, no draft subject links or editorial notes.
    fields = ("id", "source", "format", "prompt", "answers", "explanation", "origin", "edition", "review")
    rows = [{**{key: q[key] for key in fields},
             "choices": [{"id": c["id"], "label": c["label"]} for c in q["choices"]]} for q in extra["ai"]]
    print(f"Checked {len(pool)} questions, review records and {len(refs)} distinct KJV references.")
    return compact({"baseSha256": revision, "questions": rows}) + b"\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("planning", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    payload = additions(args.planning)
    print(f"Local projection: {len(payload)} bytes, SHA-256 {digest(payload)}")
    if args.check:
        require(OUTPUT.read_bytes() == payload, "Local projection is stale")
    if args.write:
        OUTPUT.parent.mkdir(exist_ok=True)
        OUTPUT.write_bytes(payload)
