import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import process from "node:process";
import test from "node:test";
import { createScriptureLookup } from "../../app/shared/scripture/lookup.ts";

const exportRoot = process.env.SHK_KJV_EXPORT_ROOT;
const manifestPath = "scripture/kjv/v1-fe56511047367be14c2335f2/manifest.json";
const manifestSha256 = "1c240249cf66d6b65289144d8ffab752e21bcade1c1c5eed42e0d5986af64d6e";

function value(result) {
  assert.equal(result.ok, true, JSON.stringify(result));
  return result.value;
}

test("pinned local KJV returns Daily readings and a cross-chapter passage", {
  skip: exportRoot ? false : "Set SHK_KJV_EXPORT_ROOT to the verified WP8 export directory",
}, async () => {
  const reads = [];
  const bytes = await readFile(resolve(exportRoot, manifestPath));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), manifestSha256);
  const manifest = JSON.parse(bytes);
  const lookup = createScriptureLookup(manifest, (name) => {
    reads.push(name);
    return readFile(resolve(exportRoot, name));
  });
  const daily = value(await lookup.getVerse("LUK.12.23"));
  assert.equal(daily.verse.label, "23");
  assert.match(daily.verse.text, /The life is more than meat/);
  const proverb = value(await lookup.getChapter("PRO.23"));
  assert.deepEqual(proverb.verses.map(({ label }) => Number(label)), Array.from({ length: 35 }, (_, n) => n + 1));
  const passage = value(await lookup.getRange("GEN.1.30", "GEN.2.3"));
  assert.deepEqual(passage.map(({ chapter, verse }) => [chapter, verse.label]),
    [[1, "30"], [1, "31"], [2, "1"], [2, "2"], [2, "3"]]);
  assert.deepEqual(reads, [
    manifest.books.LUK.chapters[11].path,
    manifest.books.PRO.chapters[22].path,
    manifest.books.GEN.chapters[0].path,
    manifest.books.GEN.chapters[1].path,
  ]);
  const layer = value(await lookup.getStrongs("GEN.1"));
  const genesis = value(await lookup.getVerse("GEN.1.2"));
  const span = layer.verses["2"].find(({ ids }) => ids.includes("H5921"));
  assert.match(genesis.verse.text, /was upon/);
  assert.equal(genesis.verse.text.slice(span.start, span.end), "upon");
  assert.equal(reads.length, 5);
  assert.equal(reads[4], manifest.books.GEN.chapters[0].strongs.path);
});

test("pinned local KJV selects first, chapter-boundary and last readable ordinals", {
  skip: exportRoot ? false : "Set SHK_KJV_EXPORT_ROOT to the verified WP8 export directory",
}, async () => {
  const bytes = await readFile(resolve(exportRoot, manifestPath));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), manifestSha256);
  const manifest = JSON.parse(bytes);
  const total = manifest.counts.readableRecords;
  assert.equal(total, 31_102);
  for (const [ordinal, book, chapter, label] of [[0, "GEN", 1, "1"], [31, "GEN", 2, "1"], [total - 1, "REV", 22, "21"]]) {
    const reads = [];
    const lookup = createScriptureLookup(manifest, (name) => {
      reads.push(name);
      return readFile(resolve(exportRoot, name));
    });
    const drawn = value(await lookup.getRandomVerse((ordinal + 0.5) / total));
    assert.deepEqual([drawn.book, drawn.chapter, drawn.verse.label], [book, chapter, label]);
    assert.deepEqual(reads, [manifest.books[book].chapters[chapter - 1].path]);
  }
});
