import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import test from "node:test";
import { createScriptureLookup, resolveTranslationSwitch } from "../../app/shared/scripture/lookup.ts";

const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const verse = (label, text, covers = [label]) => ({ label, text, covers });

function fixture({
  edition = "fixture",
  revision = "fixture-1",
  wrongChapterIdentity = false,
  wrongLayerBinding = false,
  wrongLayerRevision = false,
  wrongCount = false,
  failOnce = false,
  invalidJson = false,
  badChapterChecksum = false,
} = {}) {
  const identity = { edition, revision };
  const files = new Map();
  const reads = [];
  const path = (chapter) => "fixture/GEN/" + chapter;
  function asset(name, body) {
    const bytes = Buffer.from(JSON.stringify(body));
    files.set(name, bytes);
    return { path: name, sha256: digest(bytes) };
  }
  function chapter(number, verses) {
    const chapterIdentity = { ...identity, book: "GEN", chapter: number };
    const source = asset(path(number) + ".json", {
      ...chapterIdentity,
      ...(wrongChapterIdentity && number === 1 ? { revision: "wrong" } : {}),
      verses,
      structure: verses.map(({ label }) => ({ marker: "v", label })),
    });
    return { ...source, number, readableRecords: verses.filter(({ text }) => text).length };
  }

  const first = chapter(1, [
    verse("1-2", "Joined reading", ["1", "2"]),
    verse("3a", "Suffixed reading"),
    { ...verse("4", ""), notes: [{ at: 0, marker: "f", usfm: "A note." }] },
    verse("5", ""),
  ]);
  if (wrongCount) first.readableRecords++;
  if (invalidJson) {
    const bytes = Buffer.from("{ invalid");
    files.set(first.path, bytes);
    first.sha256 = digest(bytes);
  }
  first.strongs = asset(path(1) + ".strongs.json", {
    ...identity,
    ...(wrongLayerRevision ? { revision: "fixture-0" } : {}),
    book: "GEN",
    chapter: 1,
    chapterSha256: wrongLayerBinding ? "0".repeat(64) : first.sha256,
    offsetUnit: "utf16",
    verses: { "1-2": [{ start: 0, end: 6, ids: ["H0001"] }] },
    structure: {},
  });
  const last = chapter(2, [verse("1", "Last reading")]);
  const manifest = {
    format: 1, ...identity, label: "Synthetic fixture", bookOrder: ["GEN"],
    books: { GEN: { chapters: [first, last] } },
  };
  const reader = async (name) => {
    reads.push(name);
    if (failOnce && reads.length === 1) throw new Error("Local file unavailable");
    if (badChapterChecksum && name === first.path) return Buffer.from("{}");
    const data = files.get(name);
    if (!data) throw new Error("Fixture file missing");
    return data;
  };
  return { lookup: createScriptureLookup(manifest, reader), manifest, reader, reads, first, last };
}

function value(result) {
  assert.equal(result.ok, true, JSON.stringify(result));
  return result.value;
}

function rejectsWith(result, status, reason) {
  const expected = { ok: false, status, ...(reason === undefined ? {} : { reason }) };
  assert.deepEqual(result, expected);
}

test("keeps a combined record and a suffix at their native addresses", async () => {
  const { lookup, reads, first } = fixture();
  const left = value(await lookup.getVerse("GEN.1.1"));
  const right = value(await lookup.getVerse("GEN.1.2"));
  assert.strictEqual(left.verse, right.verse);
  assert.equal(left.verse.label, "1-2");
  assert.equal(value(await lookup.getVerse("GEN.1.1-2")).verse.label, "1-2");
  assert.equal(value(await lookup.getVerse("GEN.1.3a")).verse.label, "3a");
  assert.deepEqual(value(await lookup.getRange("GEN.1.1", "GEN.1.3a")).map(({ verse }) => verse.label), ["1-2", "3a"]);
  assert.deepEqual(value(await lookup.getRange("GEN.1.1", "GEN.1.2")).map(({ verse }) => verse.label), ["1-2"]);
  rejectsWith(await lookup.getRange("GEN.1.2", "GEN.1.1"), "invalid-reference");
  assert.deepEqual(reads, [first.path]);
});

test("preserves input order, per-passage results and chapter range order", async () => {
  const { lookup } = fixture();
  const result = await lookup.getPassages([
    { kind: "chapter", reference: "GEN.2" },
    { kind: "verse", reference: "GEN.1.9" },
    { kind: "range", start: "GEN.1.3a", end: "GEN.2.1" },
  ]);
  assert.equal(value(result[0]).chapter, 2);
  rejectsWith(result[1], "unavailable-text", "missing-verse");
  assert.deepEqual(value(result[2]).map(({ chapter, verse }) => [chapter, verse.label]), [
    [1, "3a"], [1, "4"], [1, "5"], [2, "1"],
  ]);
});

test("distinguishes invalid, outside coverage, missing, note-only, and empty references", async () => {
  const { lookup, reads } = fixture();
  rejectsWith(await lookup.getVerse("GEN.1"), "invalid-reference");
  rejectsWith(await lookup.getChapter("GEN.1.1"), "invalid-reference");
  rejectsWith(await lookup.getRange("GEN.1.1", "MAT.1.1"), "invalid-reference");
  rejectsWith(await lookup.getVerse("MAT.1.1"), "outside-coverage");
  rejectsWith(await lookup.getVerse("GEN.3.1"), "outside-coverage");
  rejectsWith(await lookup.getRange("GEN.2.1", "GEN.3.1"), "outside-coverage");
  assert.deepEqual(reads, []);
  rejectsWith(await lookup.getVerse("GEN.1.3"), "unavailable-text", "missing-verse");
  rejectsWith(await lookup.getVerse("GEN.1.4"), "unavailable-text", "note-only");
  rejectsWith(await lookup.getVerse("GEN.1.5"), "unavailable-text", "empty-verse");
});

test("shares concurrent and completed chapter reads and retries a failed read", async () => {
  const { lookup, reads, first } = fixture({ failOnce: true });
  const failures = await Promise.all([lookup.getChapter("GEN.1"), lookup.getVerse("GEN.1.2")]);
  for (const result of failures) rejectsWith(result, "load-failed");
  assert.deepEqual(reads, [first.path]);
  const [chapter, reading] = await Promise.all([lookup.getChapter("GEN.1"), lookup.getVerse("GEN.1.2")]);
  assert.strictEqual(value(chapter).verses[0], value(reading).verse);
  assert.equal(value(await lookup.getChapter("GEN.1")).revision, "fixture-1");
  assert.deepEqual(reads, [first.path, first.path]);
});

test("keeps different editions and revisions isolated even when paths match", async () => {
  const left = fixture();
  const newRevision = fixture({ revision: "fixture-2" });
  const newEdition = fixture({ edition: "alternate" });
  const fixtures = [left, newRevision, newEdition];
  const versions = await Promise.all(fixtures.map(({ lookup }) => lookup.getChapter("GEN.1")));
  assert.deepEqual(versions.map((result) => {
    const { edition, revision } = value(result);
    return [edition, revision];
  }), [["fixture", "fixture-1"], ["fixture", "fixture-2"], ["alternate", "fixture-1"]]);
  for (const { reads, first } of fixtures) {
    assert.deepEqual(reads, [left.first.path]);
    assert.equal(first.path, left.first.path);
  }
});

test("loads only the chapter chosen by a weighted draw and counts the bridge once", async () => {
  for (const [draw, number, label] of [[0, 1, "1-2"], [0.5, 1, "3a"], [2 / 3, 2, "1"], [0.999, 2, "1"]]) {
    const { lookup, reads, first, last } = fixture();
    const result = value(await lookup.getRandomVerse(draw));
    assert.equal(result.chapter, number);
    assert.equal(result.verse.label, label);
    assert.deepEqual(reads, [number === 1 ? first.path : last.path]);
  }
  const { lookup, reads } = fixture({ failOnce: true });
  rejectsWith(await lookup.getRandomVerse(-0.1), "invalid-draw");
  rejectsWith(await lookup.getRandomVerse(1), "invalid-draw");
  rejectsWith(await lookup.getRandomVerse(NaN), "invalid-draw");
  rejectsWith(await lookup.getRandomVerse(0.99), "load-failed");
  assert.equal(reads.length, 1);
  assert.equal(value(await lookup.getRandomVerse(0.99)).chapter, 2);
  assert.equal(reads.length, 2);
});

test("scopes weighted draws to the chosen book or chapter", async () => {
  const { lookup, reads, first, last } = fixture();
  rejectsWith(await lookup.getRandomVerse(0, { book: "EXO" }), "outside-coverage");
  rejectsWith(await lookup.getRandomVerse(0, { book: "GEN", chapter: 3 }), "outside-coverage");
  assert.deepEqual(reads, []);
  assert.equal(value(await lookup.getRandomVerse(0, { book: "GEN", chapter: 2 })).chapter, 2);
  assert.deepEqual(reads, [last.path]);
  assert.equal(value(await lookup.getRandomVerse(0.99, { book: "GEN", chapter: 1 })).verse.label, "3a");
  assert.equal(value(await lookup.getRandomVerse(0.99, { book: "GEN" })).chapter, 2);
  assert.deepEqual(reads, [last.path, first.path]);
});

test("rejects wrong file identity, mismatched counts and checksums, and unreadable JSON", async () => {
  for (const options of [{ wrongChapterIdentity: true }, { wrongCount: true }, { badChapterChecksum: true }]) {
    const { lookup, reads } = fixture(options);
    rejectsWith(await lookup.getRandomVerse(0), "data-mismatch");
    assert.equal(reads.length, 1);
  }
  rejectsWith(await fixture({ invalidJson: true }).lookup.getChapter("GEN.1"), "load-failed");
});

test("loads Strong’s separately, checks its binding and retains a valid chapter", async () => {
  const { lookup, reads, first } = fixture();
  const chapter = value(await lookup.getChapter("GEN.1"));
  assert.deepEqual(reads, [first.path]);
  const layer = value(await lookup.getStrongs("GEN.1"));
  assert.deepEqual(layer.verses["1-2"], [{ start: 0, end: 6, ids: ["H0001"] }]);
  assert.equal(chapter.verses[0].text.slice(0, 6), "Joined");
  assert.deepEqual(reads, [first.path, first.strongs.path]);
  assert.strictEqual(value(await lookup.getStrongs("GEN.1")), layer);
  rejectsWith(await lookup.getStrongs("GEN.2"), "annotations-unavailable");

  for (const options of [{ wrongLayerBinding: true }, { wrongLayerRevision: true }]) {
    const broken = fixture(options);
    rejectsWith(await broken.lookup.getStrongs("GEN.1"), "data-mismatch");
    assert.equal(value(await broken.lookup.getVerse("GEN.1.2")).verse.text, "Joined reading");
    assert.deepEqual(broken.reads, [broken.first.path, broken.first.strongs.path]);
  }
});

test("loads pinned supplemental word links without changing or eagerly loading the reading", async () => {
  const { manifest, reader, reads, first } = fixture();
  const supplemental = { ...first.strongs, chapterSha256: first.sha256 };
  assert.throws(() => createScriptureLookup(manifest, reader, { "GEN.1": supplemental }), /do not match/);
  manifest.books.GEN.chapters[0] = { ...first, strongs: undefined };
  assert.throws(() => createScriptureLookup(manifest, reader, {
    "GEN.1": { ...supplemental, chapterSha256: "0".repeat(64) },
  }), /do not match/);
  const lookup = createScriptureLookup(manifest, reader, { "GEN.1": supplemental });
  assert.equal(value(await lookup.getVerse("GEN.1.2")).verse.text, "Joined reading");
  assert.deepEqual(reads, [first.path]);
  assert.equal(value(await lookup.getStrongs("GEN.1")).verses["1-2"][0].ids[0], "H0001");
  assert.deepEqual(reads, [first.path, supplemental.path]);
  rejectsWith(await lookup.getStrongs("GEN.2"), "annotations-unavailable");
});

test("validates the manifest and retains a pinned copy of each asset entry", async () => {
  const { lookup, manifest, reader } = fixture();
  manifest.books.GEN.chapters[0].path = "../wrong.json";
  assert.throws(() => createScriptureLookup(manifest, reader), /Invalid Scripture edition manifest/);
  assert.equal(value(await lookup.getChapter("GEN.1")).chapter, 1);
});

test("keeps a native chapter fallback distinct from an equivalent passage", async () => {
  const source = fixture().lookup;
  const target = fixture({ edition: "second-edition" }).lookup;
  const request = { kind: "verse", reference: "GEN.1.3a" };

  assert.deepEqual(value(await resolveTranslationSwitch(source, source, request)), { kind: "equivalent", request });
  assert.deepEqual(value(await resolveTranslationSwitch(source, target, request)), {
    kind: "chapter-only", reference: "GEN.1", reason: "unverified",
  });
  const difference = {
    source: { edition: source.edition, revision: source.revision, request },
    target: { edition: target.edition, revision: target.revision },
    kind: "different",
  };
  assert.deepEqual(value(await resolveTranslationSwitch(source, target, request, difference)), {
    kind: "chapter-only", reference: "GEN.1", reason: "known-difference",
  });
});

test("accepts an exact revision-bound alignment and ignores stale or different selections", async () => {
  const source = fixture().lookup;
  const target = fixture({ edition: "second-edition" }).lookup;
  const request = { kind: "range", start: "GEN.1.1", end: "GEN.1.2" };
  const destination = { kind: "verse", reference: "GEN.2.1" };
  const alignment = {
    source: { edition: source.edition, revision: source.revision, request },
    target: { edition: target.edition, revision: target.revision },
    kind: "equivalent", request: destination,
  };

  assert.deepEqual(value(await resolveTranslationSwitch(source, target, request, alignment)), {
    kind: "equivalent", request: destination,
  });
  for (const stale of [
    { ...alignment, source: { ...alignment.source, revision: "stale" } },
    { ...alignment, target: { ...alignment.target, revision: "stale" } },
    { ...alignment, source: { ...alignment.source, request: { ...request, end: "GEN.1.3a" } } },
  ]) {
    assert.deepEqual(value(await resolveTranslationSwitch(source, target, request, stale)), {
      kind: "chapter-only", reference: "GEN.1", reason: "unverified",
    });
  }
});

test("does not treat a cut through a joined verse as a full passage equivalence", async () => {
  const source = fixture().lookup;
  const target = fixture({ edition: "second-edition" }).lookup;
  const whole = { kind: "verse", reference: "GEN.1.3a" };
  const fragment = { kind: "range", start: "GEN.1.2", end: "GEN.1.3a" };
  for (const [request, mapped] of [[whole, fragment], [fragment, whole]]) {
    const alignment = {
      source: { edition: source.edition, revision: source.revision, request },
      target: { edition: target.edition, revision: target.revision },
      kind: "equivalent", request: mapped,
    };
    assert.deepEqual(value(await resolveTranslationSwitch(source, target, request, alignment)), {
      kind: "chapter-only", reference: "GEN.1", reason: "partial-reading",
    });
  }
});

test("rejects missing or unverifiable destinations instead of guessing", async () => {
  const source = fixture().lookup;
  const { manifest, reader } = fixture({ edition: "second-edition" });
  manifest.books.GEN.chapters.shift();
  const target = createScriptureLookup(manifest, reader);
  const request = { kind: "verse", reference: "GEN.1.3a" };
  const alignment = {
    source: { edition: source.edition, revision: source.revision, request },
    target: { edition: target.edition, revision: target.revision },
    kind: "equivalent", request: { kind: "verse", reference: "GEN.2.9" },
  };

  rejectsWith(await resolveTranslationSwitch(source, target, request), "outside-coverage");
  rejectsWith(await resolveTranslationSwitch(source, target, request, alignment), "unavailable-text", "missing-verse");
  const damaged = fixture({ edition: "second-edition", badChapterChecksum: true }).lookup;
  rejectsWith(await resolveTranslationSwitch(source, damaged, request), "data-mismatch");
});
