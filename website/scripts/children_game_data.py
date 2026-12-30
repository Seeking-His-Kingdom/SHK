"""Verify the children's game drafts against the private illustration and review maps."""
import argparse
import json
import re
from pathlib import Path
from zipfile import ZipFile

from game_data import ROOT, compact, digest, require, scripture_reader


def illustrated_rounds(planning, game, drafts, count, reuse=()):
    folder = planning / "Dataset Expansion"
    review = json.loads((folder / "Game-Content-Review.json").read_bytes())
    records = {r["key"]: r for r in review["records"]}
    label, part, size, dimensions = {
        "satchel": ("answer", "clue", 3, (384, 384)),
        "shuffle": ("title", "card", 6, (600, 360)),
    }[game]

    def source(archive, name):
        raw = archive.read(name)
        require(digest(raw) == review["sources"][name], f"Reconcile review records for {name}")
        return json.loads(raw)

    books, passage = scripture_reader("bbe")

    def citation(value):
        parts = []
        for ref in value.split("; "):
            passage(ref)
            code, span = ref.split()
            parts.append(books[code]["name"] + " " + span.replace("-", "\u2013"))
        return "; ".join(parts)

    with ZipFile(folder / "Drafts" / "SHK-Expansion-Review.zip") as archive:
        entries = source(archive, drafts)["entries"]
    files, rounds, seen = {}, [], set()
    with ZipFile(folder / "Children's Game Illustrations" / "SHK-Children-Illustrations.zip") as archive:
        art = source(archive, "illustrations.json")
        groups = {row["id"]: row for row in art[game]}
        require(len(entries) == len(groups) == len(art[game]) == count, f"Check {game} selection")
        for row in entries:
            key, name = row["id"], row[label]
            group = groups.pop(key)
            cards = {c["position"]: c for c in group["cards"]}
            require(group[label] == name and name.strip(), f"Wrong title for {key}")
            require(len(row["cards"]) == len(group["cards"]) == len(cards) == size, f"Bad card count for {key}")
            verified = []
            for pos, card in enumerate(row["cards"], 1):
                mapped = cards[pos]
                require(all(mapped[k] == v for k, v in card.items()), f"Wrong artwork mapping for {key}/{pos}")
                asset_id = mapped["assetId"]
                asset = art["assets"][asset_id]
                record = records[f"{game}/{key}/{part}-{pos}"]
                require(record["contentSha256"] == digest(compact([name, row.get("choices"), card]))
                        and record["category"] == "ai_unreviewed" and record["assetId"] == asset_id
                        and record["source"] == drafts, f"Review record mismatch for {key}/{pos}")
                path, description = asset["file"], asset["alt"]
                require(re.fullmatch(rf"{game}/[a-z0-9-]+\.(webp|svg)", path), f"Invalid asset {path}")
                image = records[f"children-art/{asset_id}/image"]
                alt = records[f"children-art/{asset_id}/description"]
                require(image["fileSha256"] == asset["sha256"] and image["label"] == path
                        and image["category"] == (None if asset_id in reuse else "ai_unreviewed")
                        and alt["category"] == "ai_unreviewed" and alt["contentSha256"] == digest(compact(description)),
                        f"Check art or credit for {asset_id}")
                if asset_id not in seen:
                    raw = archive.read(path)
                    require(len(raw) == asset["bytes"] and digest(raw) == asset["sha256"], f"Invalid file {path}")
                    if asset_id not in reuse:
                        require(path.endswith(".webp") and raw[:4] == b"RIFF" and raw[8:12] == b"WEBP"
                                and (asset["width"], asset["height"]) == dimensions, f"Unexpected picture {path}")
                        files[path] = raw
                    seen.add(asset_id)
                require(description.strip() and card["caption"].strip(), f"Missing text for {key}/{pos}")
                verified.append((asset_id, path, description, citation(card["read"])))
            rounds.append((row, verified))
    require(set(reuse) <= seen, "Recheck the reused illustrations")
    return rounds, files


def export_local(projection, description):
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument("planning", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for name, raw in projection(args.planning).items():
        path = ROOT / "local-preview" / name
        if args.check:
            require(path.read_bytes() == raw, f"Local copy is stale at {name}")
        if args.write:
            path.parent.mkdir(exist_ok=True, parents=True)
            if not path.exists() or path.read_bytes() != raw:
                path.write_bytes(raw)
