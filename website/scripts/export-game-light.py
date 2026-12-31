"""Verify and export the local Windows of Light and Pieces of Light playtest.

python scripts/export-game-light.py <planning-directory> [--write | --check]
"""
import json
import re
from zipfile import ZipFile

from children_game_data import export_local
from game_data import compact, digest, require, scripture_reader


def projection(planning):
    folder = planning / "Dataset Expansion"
    review = json.loads((folder / "Game-Content-Review.json").read_bytes())
    records = {r["key"]: r for r in review["records"]}
    # Native SVG game geometry is separate from the approved sheets and draft masks.
    layouts = json.loads((planning / "2026-12-30-light-panes.json").read_bytes())
    layouts.extend(json.loads((planning / "2026-12-30-light-additions.json").read_bytes()))
    layouts.sort(key=lambda s: s["key"])
    require([s["key"] for s in layouts] == ["light-01", "light-02", "light-03", "light-04", "light-05", "light-18", "light-23"],
            "Check private Light layouts")
    source = "Light-Panes-24.json"
    books, passage = scripture_reader("bbe")
    pictures = []
    with ZipFile(folder / "Drafts" / "SHK-Expansion-Review.zip") as archive:
        raw = archive.read(source)
        require(digest(raw) == review["sources"][source], "Reconcile Light drafts")
        scenes = {scene["id"]: scene for scene in json.loads(raw)["scenes"]}
        require(len(scenes) == 24 and sum(len(s["panes"]) for s in scenes.values()) == 231,
                "Review the Light scene inventory")
        for layout in layouts:
            key, panes = layout["key"], layout["panes"]
            # Keep the dove layout in Drive for a more detailed puzzle after v0.3.
            if key == "light-04":
                continue
            row = scenes[key]
            require(row["file"] == layout["sheet"] and row["tile"] == layout["tile"]
                    and digest(archive.read(row["file"])) == layout["hash"], f"Check approved illustration for {key}")
            wording = records[f"light/{key}/wording"]
            art = records[f"light/{key}/art"]
            require(art["source"] == wording["source"] == source and art["label"] == row["title"]
                    and art["category"] == "ai_reviewed_accepted" and wording["category"] == "ai_unreviewed"
                    and wording["contentSha256"] == digest(compact([row[k] for k in ("title", "read", "caption", "look_for")])),
                    f"Check artwork and wording credits for {key}")
            names = set()
            for pane in panes:
                name = pane["name"]
                x, y = pane["label"]
                require(name.strip() and name not in names and 0 < x < 360 and 20 < y < 380
                        and 0 <= pane["sample"] < 10 and re.fullmatch(r"M[MQCLVHZ0-9 .-]+Z", pane["path"])
                        and set(pane["neighbors"]) <= names and len(pane["neighbors"]) < 10,
                        f"Bad pane {name} in {key}")
                names.add(name)
            require(sum(bool(p.get("quick")) for p in panes) == 5, f"Check five-piece mode for {key}")
            refs = []
            for ref in row["read"].split("; "):
                passage(ref)
                code, span = ref.split()
                refs.append(books[code]["name"] + " " + span.replace("-", "\u2013"))
            pictures.append({"detail": key, "name": row["title"], "reference": "; ".join(refs), "panes": panes,
                             "panel": {"after": layout["after"], "inlays": layout["inlays"]}})
            print(f"{key} {row['title']}: {len(panes)} panes, {row['read']} BBE")
    data = compact(pictures) + b"\n"
    print(f"Verified {len(pictures)} playable windows. {len(data)} bytes, {digest(data)}")
    return {"light.v1.json": data}


if __name__ == "__main__":
    export_local(projection, __doc__)
