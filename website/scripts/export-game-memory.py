"""Validate Memory Match and reuse the two local children's picture sets.

python scripts/export-game-memory.py <planning-directory> [--write | --check]
"""
import json
import re
from zipfile import ZipFile

from children_game_data import export_local, illustrated_rounds
from game_data import compact, digest, require


def projection(planning):
    folder = planning / "Dataset Expansion"
    review = json.loads((folder / "Game-Content-Review.json").read_bytes())
    with ZipFile(folder / "Children's Game Illustrations" / "SHK-Children-Illustrations.zip") as archive:
        raw = archive.read("memory-match.json")
    require(digest(raw) == review["sources"]["memory-match.json"], "Reconcile Memory Match source")
    catalog = json.loads(raw)
    reuse = set(catalog["existingPicturesAlreadyInGame"])
    require(reuse == {"object-river-basket", "object-crown", "object-letter", "object-lion"},
            "Check the original Memory Match faces")

    # Join by artwork ID. No duplicate files, captions, choices or private review fields.
    objects, files = illustrated_rounds(planning, "satchel", "Whose-Satchel-30.json", 30, reuse)
    stories, scenes = illustrated_rounds(planning, "shuffle", "Story-Shuffle-12.json", 12)
    files.update(scenes)
    assets = {key: (path, label) for _, cards in objects + stories
              for key, path, label, _ in cards if key not in reuse}
    faces = []
    for card in catalog["candidates"]:
        key, family = card["id"], card["family"]
        path, label = assets.pop(key)
        require((card["src"], card["label"], card["fit"]) == (path, label, "contain")
                and re.fullmatch(r"[a-z0-9-]+", family), f"Check card {key}")
        faces.append({"id": key, "name": label, "family": family, "image": path})
    require(not assets and len(faces) == len(files) == len({digest(v) for v in files.values()}) == 144,
            "Check missing or duplicate Memory Match artwork")
    require(len({c["family"] for c in faces}) == 64 and len({c["name"] for c in faces}) == len(faces),
            "Review similar faces and labels")
    payload = compact({"faces": faces}) + b"\n"
    print(f"144 shared images from 64 families. Catalog {len(payload)} bytes, {digest(payload)}")
    files["memory.v1.json"] = payload
    return files


if __name__ == "__main__":
    export_local(projection, __doc__)
