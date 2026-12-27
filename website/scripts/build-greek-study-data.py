"""Build versioned Greek study assets from pinned Greek editions and STEPBible TBESG."""
import argparse
from collections import Counter, defaultdict
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import quote
from urllib.request import urlopen
from zipfile import ZipFile

ASSETS = Path(__file__).resolve().parents[1] / "staging-assets"
FOLDER = "scripture/strongs/greek-study/v1/"
LEGACY = "edea985a24579a83a653c79b929478d743ed7626"
STEP_COMMIT = "5de0a47f35f0fc13dfe1430d104e5db8a4285f9c"
STEP_PATH = "Lexicons/TBESG - Translators Brief lexicon of Extended Strongs for Greek - STEPBible.org CC BY.txt"
STEP_REPO = "https://github.com/STEPBible/STEPBible-Data"
STEP_SHA256 = "734a5b64a1152f67604bf09d32f15c0ba537151961752fcf168087b41b4d93ea"
STEP = {
    "title": "Translators Brief lexicon of Extended Strong’s for Greek (TBESG)",
    "credit": "STEP Bible",
    "creditUrl": "https://www.STEPBible.org",
    "url": f"{STEP_REPO}/blob/{STEP_COMMIT}/{quote(STEP_PATH)}",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
    "sha256": STEP_SHA256,
    "changes": "Extracted part-of-speech codes for original Strong’s numbers and mapped codes to broad English labels.",
}
EDITIONS = {
    "grctisch": {
        "title": "Tischendorf Greek New Testament",
        "version": "2.7",
        "credits": ["Constantin von Tischendorf", "G. Clint Yale", "Maurice A. Robinson", "Ulrik Sandborg-Petersen", "eBible.org"],
        "source": "https://github.com/morphgnt/tischendorf-data",
        "notice": "https://ebible.org/grc-tisch/copyright.htm",
        "license": "Public domain (text and grammatical analysis)",
        "archive": "grctisch/grc-tisch_usfm.zip",
        "sha256": "f7aad3df4a3fe4480ae921d236d0cc35eea14e8fbf0077afd2da37cb2dce6d07",
        "wordCount": 137548,
    },
    "grcmt": {
        "title": "Robinson–Pierpont Byzantine Greek New Testament",
        "version": "2018",
        "credits": ["Maurice A. Robinson", "William G. Pierpont", "eBible.org"],
        "source": "https://github.com/byztxt/byzantine-majority-text",
        "notice": "https://ebible.org/grcmt/copyright.htm",
        "annotationTerms": "https://github.com/byztxt/byzantine-majority-text#copyright",
        "license": "Public domain (edition and editors’ parsing data)",
        "archive": "grcmt/grcmt_usfm.zip",
        "sha256": "8ecdf808cb4635213fecb394782531b93d8424e6685df7783debd3bbd2e35763",
        "wordCount": 140121,
    },
    "grctr": {
        "title": "Greek Textus Receptus",
        "credits": ["Adam Boyd", "eBible.org"],
        "notice": "https://ebible.org/grctr/copyright.htm",
        "license": "Public domain",
        "archive": "grctr/grctr_usfm.zip",
        "sha256": "86b727baa13602ef23ec735154b3fa970a52f6c7b3da1a2ae383b272ca8cb852",
        "wordCount": 138014,
        "structureWordCount": 112,
    },
}
# Collapse Robinson and STEPBible pronoun subclasses to one dictionary label.
POS = {
    "A": "Adjective", "ADV": "Adverb", "COND": "Conjunction", "CONJ": "Conjunction",
    "INJ": "Interjection", "N": "Noun", "PREP": "Preposition", "PRT": "Particle",
    "T": "Article", "V": "Verb", **dict.fromkeys("PCDRIKQFSX", "Pronoun"),
}
SPECIAL = {"ARAM", "HEB"}
LINE = re.compile(r"\\([a-z0-9]+)(?:[ \t]+(.*))?$")
VERSE = re.compile(r"[1-9]\d*")
CONTINUATION = {"li1", "li2", "m", "p", "pc", "pi1", "pmo", "q1", "q2", "q3", "qr"}
OUTSIDE_VERSE = {"b", "d", "mi", "mr", "ms1", "nb", "qa", "qc", "r", "s1", "s2", "sp"}
INLINE = re.compile(
    r'\\(?P<word>\+?w)[ \t]+(?P<surface>[^|\\]+)\|(?P<attributes>[^\\]+)\\(?P=word)\*'
    r"|\\(?P<note>[fx])[ \t]+.*?\\(?P=note)\*"
    r"|\\(?P<style>wj|qs|bk|add|it|\+wh)(?:\*|[ \t]+)"
    r"|\\vp[ \t]+[^\\]+\\vp\*"
)
ATTRIBUTE = re.compile(r'([a-z-]+)="([^"]*)"')
STEP_CODE = re.compile(r"(?:G|H|A|N):([A-Z]+)(?:-[A-Z0-9]+)*")

def digest(value):
    return hashlib.sha256(value).hexdigest()

def json_bytes(value, indent=None):
    return (json.dumps(value, ensure_ascii=False, indent=indent, separators=None if indent else (",", ":")) + "\n").encode("utf-8")

def compact_map(value, indent=4):
    space = " " * indent
    return ",\n".join(f"{space}{json.dumps(key)}: {json_bytes(item).decode().rstrip()}" for key, item in value.items())

def normalize(text):
    return " ".join(text.split())

def utf16(text):
    return len(text.encode("utf-16-le")) // 2

def read_legacy(repo, file):
    return subprocess.check_output(["git", "show", f"{LEGACY}:{file}"], cwd=repo)

def read_asset(entry):
    raw = (ASSETS / entry["path"]).read_bytes()
    if digest(raw) != entry["sha256"]:
        raise ValueError("Changed asset: " + entry["path"])
    return json.loads(raw)

def store(files, path, value):
    data = json_bytes(value) if not isinstance(value, bytes) else value
    if path in files:
        raise ValueError("Duplicate output: " + path)
    files[path] = data
    return {"path": path, "sha256": digest(data)}

def rows(source):
    chapter = None
    verse = None
    parts = []
    for raw in source.splitlines():
        line = raw.strip()
        if not line:
            continue
        match = LINE.fullmatch(line)
        if not match:
            raise ValueError("Unexpected source line: " + line[:40])
        marker, body = match[1], match[2] or ""
        if marker in {"c", "v"}:
            if verse is not None:
                yield chapter, verse, " ".join(parts)
                verse, parts = None, []
            if marker == "c":
                if not VERSE.fullmatch(body) or int(body) != (chapter or 0) + 1:
                    raise ValueError("Unexpected chapter: " + body)
                chapter = int(body)
            else:
                fields = body.split(maxsplit=1)
                if chapter is None or not fields or not VERSE.fullmatch(fields[0]):
                    raise ValueError("Unexpected verse: " + body[:25])
                verse = fields[0]
                parts = fields[1:]
        elif chapter is not None and marker in CONTINUATION and body:
            if verse is None:
                raise ValueError("Orphan verse continuation")
            parts.append(body)
        elif chapter is not None and marker not in CONTINUATION | OUTSIDE_VERSE:
            raise ValueError("Unsupported chapter marker: " + marker)
    if verse is not None:
        yield chapter, verse, " ".join(parts)

def tagged_structure(source, dictionary, observations, codes):
    sections = defaultdict(list)
    chapter = None
    for raw in source.splitlines():
        match = LINE.fullmatch(raw.strip())
        if not match:
            continue
        marker, body = match[1], match[2] or ""
        if marker == "c":
            chapter = int(body)
        elif chapter is not None and marker in OUTSIDE_VERSE and 'strong="' in body:
            text, offsets = words(body, dictionary, False, observations, codes)
            sections[chapter].append({"marker": marker, "text": text, "words": offsets})
    return sections

def words(raw, dictionary, morphology, observations, codes):
    pieces = []
    offsets = []
    cursor = length = 0
    for token in INLINE.finditer(raw):
        gap = raw[cursor:token.start()]
        if "\\" in gap:
            raise ValueError("Unrecognized inline USFM: " + gap[:50])
        pieces.append(gap)
        length += len(gap)
        if token["word"]:
            surface = token["surface"].strip()
            attrs = dict(ATTRIBUTE.findall(token["attributes"]))
            if set(attrs) - {"lemma", "strong", "x-morph"} or not surface:
                raise ValueError("Invalid word token: " + token[0][:70])
            strong = attrs["strong"]
            if strong not in dictionary or not dictionary[strong]["lemma_unicode"]:
                raise ValueError("Unmapped or reserved Strong’s ID: " + strong)
            morph = attrs.get("x-morph")
            if bool(morph) != morphology:
                raise ValueError("Unexpected morphology availability: " + token[0][:70])
            if morph:
                head = morph.partition("-")[0]
                if head not in POS and head not in SPECIAL:
                    raise ValueError("Unknown Robinson code: " + morph)
                codes.add(morph)
                observations[strong][head] += 1
            pieces.append(surface)
            offsets.append((length, length + len(surface), strong, attrs.get("lemma"), morph, surface))
            length += len(surface)
        cursor = token.end()
    tail = raw[cursor:]
    if "\\" in tail:
        raise ValueError("Unrecognized inline USFM: " + tail[:50])
    text = "".join(pieces) + tail
    output = []
    normalized = normalize(text)
    for start, end, strong, lemma, morph, surface in offsets:
        left = utf16(normalize(text[:start + 1])) - utf16(text[start])
        right = utf16(normalize(text[:end]))
        actual = normalized.encode("utf-16-le")[left * 2:right * 2].decode("utf-16-le")
        if actual != normalize(surface) or (output and left < output[-1][1]):
            raise ValueError("Tag does not match its edition's verse text")
        output.append([left, right, strong, lemma, morph])
    return normalized, output

def build_edition(repo, key, source, dictionary, reading, files, codes):
    file = "tools/lit-import/data/raw/bible/grc/" + source["archive"]
    archive_bytes = read_legacy(repo, file)
    if digest(archive_bytes) != source["sha256"]:
        raise ValueError("Changed archive: " + file)
    revision = "v1-" + source["sha256"][:24]
    folder = FOLDER + key + "/"
    index, observations = {}, defaultdict(Counter)
    word_count = verse_count = lemma_count = structure_word_count = 0
    natively_parsed = key != "grctr"
    with ZipFile(BytesIO(archive_bytes)) as archive:
        notice = archive.read("copr.htm").decode("utf-8-sig")
        if "public domain" not in notice.lower():
            raise ValueError("Expected public-domain source notice: " + key)
        by_book = {}
        for member in archive.namelist():
            if not member.lower().endswith((".sfm", ".usfm")):
                continue
            text = archive.read(member).decode("utf-8-sig")
            book = re.match(r"\\id\s+(\S+)", text.strip()).group(1)
            if book in reading["bookOrder"]:
                if book in by_book:
                    raise ValueError("Duplicate book " + book)
                by_book[book] = text
            elif re.search(r"(?m)^\\c\s+[1-9]", text):
                raise ValueError("Unexpected reading book: " + book)
        if set(by_book) != set(reading["bookOrder"]):
            raise ValueError("Edition's book coverage changed: " + key)
        for book in reading["bookOrder"]:
            chapters = defaultdict(dict)
            for chapter, verse, raw in rows(by_book[book]):
                if verse in chapters[chapter] or (chapters[chapter] and int(verse) <= int(next(reversed(chapters[chapter])))):
                    raise ValueError("Duplicate or unsorted verse: " + book)
                try:
                    text, offsets = words(raw, dictionary, natively_parsed, observations, codes)
                except ValueError as error:
                    raise ValueError(f"{key} {book}.{chapter}.{verse}: {error}") from error
                word_count += len(offsets)
                lemma_count += sum(bool(word[3]) for word in offsets)
                verse_count += 1
                chapters[chapter][verse] = {"text": text, "words": offsets}
            reference_chapters = reading["books"][book]["chapters"]
            if list(chapters) != [item["number"] for item in reference_chapters]:
                raise ValueError("Edition's chapter coverage changed: " + book)
            structures = tagged_structure(by_book[book], dictionary, observations, codes) if not natively_parsed else {}
            for prior in reference_chapters:
                chapter = prior["number"]
                current = chapters[chapter]
                metadata = {"edition": key, "revision": revision, "book": book, "chapter": chapter}
                if not natively_parsed:
                    baseline = read_asset(prior)
                    if [(row["label"], row["text"]) for row in baseline["verses"]] != [(label, row["text"]) for label, row in current.items()]:
                        raise ValueError(f"TR Strong’s source does not match the staged reading at {book}.{chapter}")
                    metadata["readingChapterSha256"] = prior["sha256"]
                    sections = structures.get(chapter, [])
                    for section in sections:
                        candidates = [i for i, row in enumerate(baseline["structure"])
                                      if row.get("marker") == section["marker"] and row.get("text") == section["text"]]
                        if len(candidates) != 1:
                            raise ValueError(f"TR tagged heading does not uniquely match the reading at {book}.{chapter}")
                        section["readingStructureIndex"] = candidates[0]
                        structure_word_count += len(section["words"])
                    if sections:
                        metadata["structure"] = sections
                head = json_bytes(metadata, 2).decode().rstrip()[:-2]
                chapter_data = (head + ',\n  "verses": {\n' + compact_map(current) + "\n  }\n}\n").encode("utf-8")
                index[book + "." + str(chapter)] = store(files, f"{folder}{book}/{chapter:03}.json", chapter_data)
    if len(index) != 260 or word_count != source["wordCount"]:
        raise ValueError(f"Unexpected {key} coverage: {len(index)} chapters, {word_count} tags")
    if structure_word_count != source.get("structureWordCount", 0):
        raise ValueError(f"Unexpected {key} structural tag count: {structure_word_count}")
    return {"edition": key, "revision": revision, "source": {**source, "archive": file},
            "nativeMorphology": natively_parsed, "verseCount": verse_count, "lemmaCount": lemma_count,
            "structureWordCount": structure_word_count, "chapterCount": len(index), "chapters": index}, observations

def lexical_codes(step_source, active_ids):
    step = defaultdict(set)
    forms = defaultdict(set)
    for row in step_source.decode("utf-8-sig").splitlines():
        columns = row.split("\t")
        if len(columns) >= 6 and columns[0] in active_ids:
            raw = columns[5].strip()
            if raw:
                step[columns[0]].add(raw)
            if columns[1].strip().endswith("= a Form of") and columns[2] in active_ids and columns[2] != columns[0]:
                forms[columns[0]].add(columns[2])
    return step, forms

def label_codes(raw_codes):
    return sorted({POS[code] for raw in raw_codes for code in STEP_CODE.findall(raw) if code in POS})

def build(repo, step_path, output, check):
    if step_path:
        step_source = step_path.read_bytes()
    else:
        with urlopen(f"https://raw.githubusercontent.com/STEPBible/STEPBible-Data/{STEP_COMMIT}/" + quote(STEP_PATH), timeout=30) as response:
            step_source = response.read()
    if digest(step_source) != STEP_SHA256:
        raise ValueError("STEPBible source differs from the pinned revision")

    legacy_dictionary_commit = "04bd94a4782c8398fbba0cfdd59fc421bd84c373"
    def old_dictionary_file(path):
        return subprocess.check_output(["git", "show", f"{legacy_dictionary_commit}:website/staging-assets/{path}"], cwd=ASSETS)
    greek_pin = json.loads(old_dictionary_file("strongs-greek.json"))
    original = old_dictionary_file(greek_pin["path"])
    if digest(original) != greek_pin["sha256"]:
        raise ValueError("Changed CC0 Greek dictionary baseline")
    lexicon = json.loads(original)
    active_ids = {id for id, entry in lexicon["entries"].items() if entry["lemma_unicode"]}
    if len(active_ids) != 5523 or len(lexicon["entries"]) != 5624:
        raise ValueError("Unexpected original dictionary coverage")
    step, forms = lexical_codes(step_source, active_ids)
    if set(step) != active_ids:
        raise ValueError("STEPBible dictionary numbering no longer matches the active entries")

    scripture = json.loads((ASSETS / "scripture/index.json").read_bytes())
    tr = next(edition for edition in scripture["editions"] if edition["id"] == "grctr")
    reading = read_asset({"path": f"scripture/grctr/{tr['revision']}/manifest.json", "sha256": tr["manifestSha256"]})
    files, editions, observations, codes = {}, {}, {}, set()
    for key, source in EDITIONS.items():
        editions[key], observations[key] = build_edition(repo, key, source, lexicon["entries"], reading, files, codes)

    labels, evidence, disagreement, form_fallbacks = {}, {}, [], {}
    for id in sorted(active_ids):
        native = {key: dict(sorted(rows[id].items())) for key, rows in observations.items() if rows.get(id)}
        lexical = sorted(step[id])
        corpus = sorted({POS[code] for entries in native.values() for code in entries if code in POS})
        chosen = label_codes(lexical)
        if chosen and corpus and set(chosen) != set(corpus):
            disagreement.append(id)
        chosen = chosen or corpus
        record = {"lexicalCodes": lexical, "tagCounts": native}
        if forms.get(id):
            record["stepBibleFormOf"] = sorted(forms[id])
        if not chosen and len(forms.get(id, ())) == 1:
            reference = next(iter(forms[id]))
            chosen = label_codes(step[reference])
            if chosen:
                record["labelFromFormOf"] = reference
                form_fallbacks[id] = reference
        if not chosen:
            raise ValueError("No verified headword label for " + id)
        labels[id] = chosen
        evidence[id] = record

    evidence_file = store(files, FOLDER + "lexical-evidence.json",
        ("{\n" + compact_map(evidence, 2) + "\n}\n").encode())
    code_index = store(files, FOLDER + "morphology-codes.json", {
        "reference": "https://github.com/byztxt/robinson-documentation/blob/master/doc/PARSING.COD",
        "partOfSpeech": POS,
        "foreignWordCodes": sorted(SPECIAL),
        "codes": {code: POS.get(code.partition("-")[0]) for code in sorted(codes)},
    })
    stats = {
        "dictionaryEntries": len(active_ids), "labeledEntries": len(labels),
        "reservedNumbers": len(lexicon["entries"]) - len(active_ids), "multipleLabels": sum(len(v) > 1 for v in labels.values()),
        "dictionaryCorpusDisagreements": disagreement, "labelsFromFormOf": form_fallbacks,
    }
    index = store(files, FOLDER + "index.json", json_bytes({
        "format": 1, "offsetUnit": "utf16", "wordFields": ["start", "end", "strongsId", "lemma", "morphology"],
        "legacyCommit": LEGACY,
        "dictionaryLabels": stats, "evidence": evidence_file, "codeIndex": code_index,
        "stepBible": STEP, "editions": editions,
    }, 2))
    index_pin = {**index, "labeledEntries": len(labels), "reservedNumbers": stats["reservedNumbers"],
                 "multipleLabels": stats["multipleLabels"], "editions": {id: value["chapterCount"] for id, value in editions.items()}}

    attribution = {**lexicon["source"], "licenseNote": "Original dictionary fields are CC0. The partsOfSpeech field is adapted from STEP Bible under CC BY 4.0.", "partsOfSpeech": {
        "title": STEP["title"], "credit": STEP["credit"], "creditUrl": STEP["creditUrl"], "url": STEP["url"],
        "license": STEP["license"], "licenseUrl": STEP["licenseUrl"], "sha256": STEP_SHA256, "changes": STEP["changes"],
        "entries": len(labels), "reservedNumbers": stats["reservedNumbers"], "studyIndexSha256": index["sha256"]
    }}
    lead = json_bytes({"format": 1, "source": attribution}, 2).decode().rstrip()[:-2]
    contents = (lead + ',\n  "partsOfSpeech": {\n' + compact_map(labels) + '\n  },\n  "entries": {\n'
                + compact_map(lexicon["entries"]) + "\n  }\n}\n").encode()
    assert json.loads(contents)["entries"] == lexicon["entries"]
    pin = {**greek_pin, **store(files, "scripture/strongs/greek.v2.json", contents), "source": attribution}
    store(files, "strongs-greek.json", json_bytes(pin, 2))
    store(files, "greek-study.json", json_bytes(index_pin, 2))
    for name, data in files.items():
        path = output / name
        if check:
            if path.read_bytes() != data:
                raise ValueError("Generated data differs: " + name)
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    print(json.dumps({"greekDictionary": pin["sha256"], "nativeStudy": index_pin,
        "labelsFromFormOf": form_fallbacks, "sourceDisagreements": len(disagreement),
        "tokens": {id: value["source"]["wordCount"] for id, value in editions.items()}}, ensure_ascii=True))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--legacy-repo", required=True, type=Path)
    parser.add_argument("--stepbible", type=Path, help="Optional local copy of the exact pinned TBESG file")
    parser.add_argument("--output", type=Path, default=ASSETS)
    parser.add_argument("--check", action="store_true", help="Verify generated assets without writing")
    args = parser.parse_args()
    build(args.legacy_repo, args.stepbible, args.output, args.check)
