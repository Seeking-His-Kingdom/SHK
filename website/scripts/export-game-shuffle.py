"""Validate Story Shuffle and optionally write the local Games preview.

python scripts/export-game-shuffle.py <planning-directory> [--write | --check]
"""
from children_game_data import export_local, illustrated_rounds
from game_data import compact, digest, require

# Insert the new accounts between existing stories. Within the ministry of
# Jesus, follow the supplied story order without asserting an exact chronology.
AFTER = {
    "shk-story-0002": ["story-shuffle-01-01"],
    "shk-story-0005": ["story-shuffle-01-02", "story-shuffle-01-03", "story-shuffle-01-04"],
    "shk-story-0006": ["story-shuffle-01-05", "story-shuffle-01-06"],
    "shk-story-0008": ["story-shuffle-02-01", "story-shuffle-02-02", "story-shuffle-02-03",
                       "story-shuffle-02-04", "story-shuffle-02-05"],
    "shk-story-0010": ["story-shuffle-02-06"],
}


def projection(planning):
    entries, files = illustrated_rounds(planning, "shuffle", "Story-Shuffle-12.json", 12)
    stories = []
    for row, cards in entries:
        scenes = [[{"image": path, "description": alt}, card["caption"], source]
                  for card, (_, path, alt, source) in zip(row["cards"], cards, strict=True)]
        stories.append({"id": row["id"], "title": row["title"], "scenes": scenes})
    require(len(files) == 72 and len({digest(raw) for raw in files.values()}) == 72, "Recheck scene artwork")
    require(sorted(s["id"] for s in stories) == sorted(k for batch in AFTER.values() for k in batch),
            "Review story order")
    payload = compact({"after": AFTER, "stories": stories}) + b"\n"
    print(f"Checked {len(stories)} new stories and 72 illustrated captions with BBE readings.")
    print(f"{len(files)} local WebPs, {sum(map(len, files.values()))} bytes. Data {len(payload)} bytes, {digest(payload)}")
    files["shuffle.v1.json"] = payload
    return files


if __name__ == "__main__":
    export_local(projection, __doc__)
