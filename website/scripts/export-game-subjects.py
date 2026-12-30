"""Project checked Game Subjects for local play. No release assets are written.

python scripts/export-game-subjects.py <planning-directory> [--scriptle] [--write | --check]
Use --scriptle for the separate Scriptle selection only.
Without a flag this validates inputs and prints counts without writing files.
"""
import argparse
import json
import re
from pathlib import Path
from zipfile import ZipFile

from game_data import ROOT, SCRIPTURE, checked, compact, digest, kjv_reader, require

OUTPUT = ROOT / "local-preview" / "game-subjects.v1.json"
PILOT = "SHK_GAME_SUBJECTS_PILOT.json"
ADDITIONS = "Game-Subjects-572.json"
GAMES = {"Twenty Questions": "twenty", "Passphrase": "passphrase", "Hangman": "hangman"}
# Short identity labels, never part of a Hangman answer.
LABELS = {
    "draft-noah-1": "Noah",
    "draft-bd-Philip_1": "apostle",
    "draft-bd-John_2": "son of Zebedee",
    "draft-bd-James_1": "son of Zebedee",
    "draft-bd-Mary_3": "sister of Martha",
    "draft-bd-Azariah_3": "king of Judah",
    "draft-bd-Azariah_18": "Daniel’s companion",
    "draft-bd-Canaan_1": "son of Ham",
    "draft-011-10": "region",
}


def scriptle_profiles(folder, review, subjects, books, passage):
    # Resolve identities at export time. Scriptle does not download the other games' catalog.
    def source(filename):
        return checked(folder / "Scriptle" / filename, review["sources"]["Scriptle/" + filename])

    selection = source("Scriptle-Eligibility.json")
    inputs = selection["inputs"]
    require(inputs["gameSubjectsPilot"]["sha256"] == review["sources"][PILOT]
            and inputs["expansion"]["memberSha256"] == review["sources"][ADDITIONS],
            "Scriptle expects a different Game Subjects snapshot")
    originals = selection["originalIds"]
    additions = selection["candidateIdsExistingEras"]
    active = originals + additions
    excluded = selection["candidateIdsProposedEraOnly"] + sum(selection["heldIds"].values(), [])
    people = {x["id"]: x for x in subjects if x["category"] == "People"}
    require(len(originals) == 13 and len(active) == 210 and len(active + excluded) == len(people)
            and set(active + excluded) == set(people), "Recheck the Scriptle selection and holds")
    ledger = {r["key"]: r for r in review["records"] if r["key"].startswith("scriptle/")}
    profiles = {}
    for filename in ("Scriptle-Original-13.json", "Scriptle-Candidates-237.json"):
        data = source(filename)
        require(selection["metadata"]["sourceFileSha256"][filename] == review["sources"]["Scriptle/" + filename],
                f"Scriptle selection is stale for {filename}")
        if filename == "Scriptle-Original-13.json":
            require([p["id"] for p in data["profiles"]] == originals, "Pilot order changed")
        for profile in data["profiles"]:
            key = profile["id"]
            record = ledger[f"scriptle/{key}/clues"]
            person = people[key]
            evidence = data["evidenceById"][key]
            require(key not in profiles and record["source"] == "Scriptle/" + filename
                    and record["category"] in review["categories"] and record["label"] == profile["label"],
                    f"Recheck Scriptle review record for {key}")
            gender = person.get("gender_from_source") or person["gender"]["value"]
            require(person["name"] == evidence["name"]
                    and person["bibledata"]["person_id"] == evidence["personId"]
                    and person["verse_frequency"]["count"] == profile["verses"]
                    and {"male": "Man", "female": "Woman"}[gender] == profile["gender"]
                    and evidence["roleEvidence"] == (profile.get("roleRef") or profile["story"]),
                    f"Scriptle disagrees with source evidence for {key}")
            if key in additions:
                require(evidence["selection"] == "candidate_for_local_test", f"Held profile {key}")
            profiles[key] = profile
    require(profiles.keys() == people.keys(), "Scriptle inventory differs from Game Subjects")
    codes = {book["name"]: code for code, book in books.items()}
    readings = {profiles[key][field] for key in active for field in ("story", "roleRef")
                if profiles[key].get(field)}
    for ref in readings:
        book, span = ref.rsplit(" ", 1)
        passage(codes[book] + " " + span.replace("–", "-"))
    # Only the additional gameplay fields cross into the local client. The
    # existing pilot, sections, lengths and frequency bands are supplied by the game.
    fields = ("id", "label", "aliases", "gender", "role", "era", "verses", "story", "roleRef")
    rows = [{k: profiles[key][k] for k in fields if k in profiles[key]} for key in additions]
    print(f"Scriptle: {len(originals)} existing + {len(rows)} additional, {len(readings)} KJV readings.")
    return compact({"originalIds": originals, "profiles": rows}) + b"\n"


def additions(planning, scriptle=False):
    folder = planning / "Dataset Expansion"
    selection = json.loads((folder / "Twenty-Questions-Local.json").read_bytes())
    review = json.loads((folder / "Game-Content-Review.json").read_bytes())
    pilot = json.loads((SCRIPTURE / "curated" / "subjects.v1.json").read_bytes())
    with ZipFile(folder / "Drafts" / "SHK-Expansion-Review.zip") as archive:
        raw = archive.read(ADDITIONS)
    original = (planning / PILOT).read_bytes()
    for key, filename, data in [("originals", PILOT, original), ("additions", ADDITIONS, raw)]:
        require(selection[key] == {"file": filename, "sha256": digest(data)}
                and review["sources"][filename] == digest(data), f"Source mismatch for {filename}")
    require(pilot["metadata"]["sources"]["gameSubjects"]["sha256"] == digest(original),
            "Local pilot differs from the reviewed source")
    base = json.loads(original)["subjects"]
    rows = json.loads(raw)["subjects"]
    ids = [x["id"] for x in base + rows]
    require(len(base) == 28 and len(ids) == len(set(ids)) == 600, "Unexpected subject inventory")
    require([x["id"] for x in pilot["subjects"]] == ids[:len(base)], "Pilot IDs changed")
    require(set(LABELS) <= set(ids), "Recheck identity labels")
    held = {item["id"] for item in selection["hold"]}
    require(held == {"draft-bd-Artaxerxes_1"}
            and selection["subjectIds"] == [key for key in ids if key not in held],
            "Recheck the Twenty Questions selection")
    records = {r["key"]: r for r in review["records"] if r["key"].startswith("subjects/")}
    require(len(records) == len(ids), "Missing subject review records")
    books, passage = kjv_reader()
    require(selection["includeBookCategory"] and len(books) == selection["bookCountAtReview"] == 66,
            "Recheck book selection")
    output = []
    for index, item in enumerate(base + rows):
        key = item["id"]
        record = records[f"subjects/{key}/editorial"]
        require(record["contentSha256"] == digest(compact(item))
                and record["source"] == (PILOT if index < len(base) else ADDITIONS)
                and record["category"] in review["categories"], f"Untracked revision of {key}")
        texts = {ref: passage(ref) for ref in item["identity_refs"]}
        if index < len(base):
            continue  # The original game selections and aliases stay in the pilot.
        games = [GAMES[name] for name in item["proposed_games"]]
        require(len(games) == len(set(games)) and "twenty" in games, f"Unexpected games for {key}")
        if key in held:
            games.remove("twenty")
        name = item["name"]
        require(name == name.strip() == item["playable_spelling"] and name and games,
                f"Recheck name or spelling for {key}")
        aliases = []
        if "kjv_name_check" in item:
            check = item["kjv_name_check"]
            form = check["form"]
            require(form.replace("-", "").casefold() in texts[check["ref"]].replace("-", "").casefold(),
                    f"Name missing from KJV at {check['ref']} for {key}")
            if form != name and form.isalpha():
                aliases.append(form)
        if item.get("search_suggestion"):
            aliases.append(item["search_suggestion"])
        # Keep only gameplay fields. Never send the private ledger, notes or source profiles.
        row = {"id": key, "category": item["category"], "name": name, "games": games}
        if key in LABELS:
            row["qualifier"] = LABELS[key]
        if aliases:
            row["aliases"] = aliases
        if "twenty" in games:
            row["reading"] = next(iter(texts)).replace(" ", ".").replace(":", ".")
        output.append(row)

    counts = {game: len(base) + sum(game in x["games"] for x in output) for game in GAMES.values()}
    require(counts == {"twenty": 599, "passphrase": 546, "hangman": 467}
            and counts["twenty"] + len(books) == selection["allCategoryCount"] == 665,
            f"Unexpected local selections {counts}")
    print("Checked 600 subjects, review records and KJV addresses.")
    print(f"Eligible identities before books and Hangman deduplication: {counts}. Books: {len(books)}")
    if scriptle:
        return scriptle_profiles(folder, review, base + rows, books, passage)
    return compact({"pilotSha256": digest(original), "subjects": output}) + b"\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("planning", type=Path)
    parser.add_argument("--scriptle", action="store_true")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    payload = additions(args.planning, args.scriptle)
    output = OUTPUT.with_name("scriptle.v1.json") if args.scriptle else OUTPUT
    print(f"Local projection: {len(payload)} bytes, SHA-256 {digest(payload)}")
    if args.check:
        require(output.read_bytes() == payload, "Local projection is stale")
    if args.write:
        output.parent.mkdir(exist_ok=True)
        output.write_bytes(payload)
