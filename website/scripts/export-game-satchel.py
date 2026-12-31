"""Check the private Whose Satchel sources and optionally prepare a local playtest.

python scripts/export-game-satchel.py <planning-directory> [--write | --check]
"""
from children_game_data import export_local, illustrated_rounds
from game_data import compact, digest, require

DRAFTS = "Whose-Satchel-30.json"
REUSE = {"object-river-basket": "Basket", "object-crown": "Crown",
         "object-letter": "Letter", "object-lion": "Lion"}
# v0.3 selection in narrative order. The original six live in satchelRound.ts.
ORDER = ["Noah", "Joseph", "Moses", "David", "Elijah", "Jonah", "Esther", "Peter", "Zacchaeus"]
# Apply the owner's revisions after the archived draft and artwork have been verified.
CLUE_EDITS = {
    ("Elijah", "Altar"): ("I prayed on Mount Carmel, and fire came down on the altar.",
                          "1 Kings 18:20; 1 Kings 18:30; 1 Kings 18:36–38"),
    ("Zacchaeus", "Coins"): ("I was a rich tax collector.", "Luke 19:2"),
    ("Zacchaeus", "Tree"): ("I was too short to see Jesus over the crowd, so I climbed a tree.", "Luke 19:2–4"),
}


def projection(planning):
    entries, files = illustrated_rounds(planning, "satchel", DRAFTS, 30, REUSE)
    edits = CLUE_EDITS.copy()
    rounds = []
    for row, cards in entries:
        key, name, choices = row["id"], row["answer"], row["choices"]
        if name not in ORDER:
            continue
        require(len(choices) == len(set(choices)) == 3 and name in choices
                and all(option.strip() for option in choices), f"Bad choices for {key}")
        clues = []
        for clue, (asset_id, path, description, source) in zip(row["cards"], cards, strict=True):
            prompt, source = edits.pop((name, clue["picture"]), (clue["caption"], source))
            public = [clue["picture"], prompt, description]
            require(all(s.strip() and name.casefold() not in s.casefold() for s in public),
                    f"Missing clue or visible answer at {key}")
            drawing = {"item": REUSE[asset_id]} if asset_id in REUSE else {"image": path}
            clues.append({"label": clue["picture"], "prompt": prompt, "description": description,
                          "source": source, **drawing})
        rounds.append({"id": key, "person": name, "choices": choices, "clues": clues})
    require(not edits, f"Missing selected clues for {list(edits)}")
    names = ["Noah", "Moses", "David", "Jonah", "Esther", "Peter"] + [r["person"] for r in rounds]
    require(sorted(ORDER) == sorted(names) and len(set(names)) == 9, "Review narrative order")
    require(len(files) == 72, "Recheck the illustration selection")
    payload = compact({"order": ORDER, "rounds": rounds}) + b"\n"
    # Memory Match separately exports the full object collection.
    files = {c["image"]: files[c["image"]] for r in rounds for c in r["clues"] if "image" in c}
    print(f"Selected {len(rounds)} new rounds with {sum(len(r['clues']) for r in rounds)} clues and BBE readings.")
    print(f"{len(files)} local WebPs, {sum(map(len, files.values()))} bytes. Data {len(payload)} bytes, {digest(payload)}")
    files["satchel.v1.json"] = payload
    return files


if __name__ == "__main__":
    export_local(projection, __doc__)
