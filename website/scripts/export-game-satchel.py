"""Check the private Whose Satchel sources and optionally prepare a local playtest.

python scripts/export-game-satchel.py <planning-directory> [--write | --check]
"""
from children_game_data import export_local, illustrated_rounds
from game_data import compact, digest, require

DRAFTS = "Whose-Satchel-30.json"
REUSE = {"object-river-basket": "Basket", "object-crown": "Crown",
         "object-letter": "Letter", "object-lion": "Lion"}
# Narrative order for the parent option. The original six keep their relative order.
ORDER = [
    "Noah", "Abraham", "Sarah", "Rebekah", "Jacob", "Joseph", "Moses", "Miriam",
    "Joshua", "Rahab", "Deborah", "Gideon", "Naomi", "Ruth", "Boaz", "Hannah",
    "Samuel", "David", "Solomon", "Elijah", "Elisha", "Jonah", "Daniel", "Esther",
    "Nehemiah", "Zechariah", "Elizabeth", "Mary", "John the Baptist", "Andrew",
    "Peter", "Philip", "Martha", "Zacchaeus", "Paul", "Lydia",
]


def projection(planning):
    entries, files = illustrated_rounds(planning, "satchel", DRAFTS, 30, REUSE)
    rounds = []
    for row, cards in entries:
        key, name, choices = row["id"], row["answer"], row["choices"]
        require(len(choices) == len(set(choices)) == 3 and name in choices
                and all(option.strip() for option in choices), f"Bad choices for {key}")
        clues = []
        for clue, (asset_id, path, description, source) in zip(row["cards"], cards, strict=True):
            public = [clue["picture"], clue["caption"], description]
            require(all(s.strip() and name.casefold() not in s.casefold() for s in public),
                    f"Missing clue or visible answer at {key}")
            drawing = {"item": REUSE[asset_id]} if asset_id in REUSE else {"image": path}
            clues.append({"label": clue["picture"], "prompt": clue["caption"], "description": description,
                          "source": source, **drawing})
        rounds.append({"id": key, "person": name, "choices": choices, "clues": clues})
    names = ["Noah", "Moses", "David", "Jonah", "Esther", "Peter"] + [r["person"] for r in rounds]
    require(sorted(ORDER) == sorted(names) and len(set(names)) == 36, "Review narrative order")
    require(len(files) == 72, "Recheck the illustration selection")
    payload = compact({"order": ORDER, "rounds": rounds}) + b"\n"
    print(f"Checked {len(rounds)} new rounds, 90 clues and BBE readings, {len(files) + len(REUSE)} pictures.")
    print(f"{len(files)} local WebPs, {sum(map(len, files.values()))} bytes. Data {len(payload)} bytes, {digest(payload)}")
    files["satchel.v1.json"] = payload
    return files


if __name__ == "__main__":
    export_local(projection, __doc__)
