import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";
import { createScriptureLookup } from "../../app/shared/scripture/lookup.ts";
import { readGospelRange } from "../../app/shared/scripture/gospel-parallel-readings.ts";
import { requestLocation } from "../../app/shared/scripture/reader-location.ts";

const assets = new URL("../../staging-assets/", import.meta.url);
const read = path => readFile(new URL(path, assets));
const index = JSON.parse(await read("scripture/index.json"));
const source = await readFile(new URL("../../app/data/gospel-parallels/gospel-parallels.v1.json", import.meta.url));
const parallels = JSON.parse(source);
const passages = parallels.episodes.flatMap(({ passages }) => passages);
const hash = value => createHash("sha256").update(value).digest("hex");
const catalogs = new Map();

async function catalog(id) {
  if (!catalogs.has(id)) {
    catalogs.set(id, (async () => {
      const edition = index.editions.find(edition => edition.id === id);
      const bytes = await read(`scripture/${id}/${edition.revision}/manifest.json`);
      assert.equal(hash(bytes), edition.manifestSha256);
      const manifest = JSON.parse(bytes);
      return { books: manifest.books, lookup: createScriptureLookup(manifest, read) };
    })());
  }
  return catalogs.get(id);
}

async function comparison(id, start, end) {
  const range = requestLocation({ kind: "range", start, end });
  assert.ok(range?.endVerse);
  const result = await readGospelRange(await catalog(id), range);
  assert.ok(result.ok, `${id}: ${start}–${end} ${JSON.stringify(result)}`);
  return result.value;
}

test("the Website retains the approved reference export and its license", async () => {
  assert.equal(hash(source), "1538da6353d169b0a1b45e6e41c5fb7fd46617af7554461725e7b3a0a7315345");
  const license = await readFile(new URL("../../app/data/gospel-parallels/LICENSE", import.meta.url));
  assert.equal(hash(license), "72f0f80b109e558d9519081514ebed672cf96fa5b0b83f403f2bddfbc1a80e49");
  assert.equal(parallels.episodes.length, 209);
  assert.equal(passages.length, 406);
});

test("every indexed range loads in all six Gospel editions", async () => {
  const alternateReadings = [
    "JHN.5:4", "LUK.17:36", "LUK.23:17", "MAT.17:21", "MAT.18:11", "MAT.23:14",
    "MRK.11:26", "MRK.15:28", "MRK.7:16", "MRK.9:44", "MRK.9:46",
  ];
  for (const id of ["kjv", "web", "asv", "bsb", "bbe", "grctr"]) {
    const edition = await catalog(id);
    const notes = new Set();
    const omitted = new Set();
    for (const { start, end } of passages) {
      const reading = await comparison(id, start, end);
      const book = start.split(".")[0];
      for (const row of reading.verses.filter(({ verse }) => !verse.text.trim() && verse.notes?.length)) {
        notes.add(`${book}.${row.chapter}:${row.verse.label}`);
      }
      for (const address of reading.omitted) omitted.add(`${book}.${address}`);
      const original = await edition.lookup.getRange(start, end);
      if (original.ok) {
        const native = original.value.filter(({ verse }) => verse.text.trim() || verse.notes?.length);
        assert.deepEqual(reading.verses, native, `${id}: ${start}–${end}`);
      } else {
        assert.equal(original.status, "unavailable-text");
        assert.ok(reading.verses.length || reading.omitted.length, `${id}: ${start}–${end}`);
      }
    }
    assert.deepEqual([...notes].sort(), id === "asv" ? alternateReadings : id === "web" ? ["LUK.17:36"] : [], id);
    assert.deepEqual([...omitted].sort(), id === "bsb" ? alternateReadings : [], id);
  }
});

test("omitted and source-note-only endpoints keep the rest of the native passage", async () => {
  const omitted = await comparison("bsb", "MAT.17.14", "MAT.17.21");
  assert.deepEqual(omitted.omitted, ["17:21"]);
  assert.equal(omitted.verses.at(0).verse.label, "14");
  assert.equal(omitted.verses.at(-1).verse.label, "20");

  const asv = await comparison("asv", "MAT.17.14", "MAT.17.21");
  assert.deepEqual(asv.omitted, []);
  assert.equal(asv.verses.at(-1).verse.label, "21");
  assert.equal(asv.verses.at(-1).verse.text, "");
  assert.ok(asv.verses.at(-1).verse.notes.length > 0);

  const web = await comparison("web", "LUK.17.34", "LUK.17.37");
  assert.deepEqual(web.verses.filter(({ verse }) => !verse.text.trim() && verse.notes?.length)
    .map(({ verse }) => verse.label), ["36"]);
  assert.deepEqual(web.verses.map(({ verse }) => verse.label), ["34", "35", "36", "37"]);
});
