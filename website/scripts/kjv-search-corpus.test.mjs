import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { URL } from "node:url";
import { searchScriptureText } from "../app/shared/scripture/scripture-text-search.ts";
import { buildKjvSearchCorpus, kjvSearchSource } from "./kjv-search-corpus.ts";

function searchVerses(query, ...texts) {
  return searchScriptureText({ edition: "kjv", verses: texts.map((text, position) => [`GEN.1.${position + 1}`, text]) }, query);
}

test("matches whole words and literal phrases, folding case and separating punctuation", () => {
  const rows = searchVerses("Grace through faith", "GRACE, through faith.", "grace through living faith", "disgrace through faith");
  assert.deepEqual(rows, [{
    edition: "kjv", reference: "GEN.1.1", text: "GRACE, through faith.", matches: [{ start: 0, end: 20 }],
  }]);
  assert.deepEqual(searchVerses("grace", "disgrace", "graces", "graceful"), []);
  assert.deepEqual(searchVerses("born again", "ye must be born", "again"), []);
  assert.deepEqual(searchVerses("  …  ", "In the beginning"), []);
});

test("keeps original offsets and all matches in a single verse, including overlaps", () => {
  const text = "𐐀 God’s and GOD'S. God.";
  const matches = searchVerses("god's", text)[0].matches;
  assert.deepEqual(matches, [{ start: 3, end: 8 }, { start: 13, end: 18 }]);
  assert.deepEqual(matches.map(({ start, end }) => text.slice(start, end)), ["God’s", "GOD'S"]);
  assert.deepEqual(searchVerses("God", text)[0].matches, [{ start: 20, end: 23 }]);
  assert.deepEqual(searchVerses("love love", "love love love")[0].matches, [{ start: 0, end: 9 }, { start: 5, end: 14 }]);
  assert.deepEqual(searchVerses("CAFÉ", "Cafe\u0301")[0].matches, [{ start: 0, end: 5 }]);
});

test("builds a deterministic KJV corpus and matches the approved examples in Bible order", async () => {
  const readAsset = name => readFile(new URL("../staging-assets/" + name, import.meta.url));
  const release = JSON.parse((await readAsset("scripture/index.json")).toString("utf8"));
  const { pin, path } = kjvSearchSource(release);
  const bytes = await buildKjvSearchCorpus(pin, readAsset);
  assert.deepEqual(await buildKjvSearchCorpus(pin, readAsset), bytes);
  const corpus = JSON.parse(bytes.toString("utf8"));
  assert.equal(path, `scripture/kjv/${pin.revision}/text-search.v1.json`);
  assert.equal(corpus.format, 1);
  assert.equal(corpus.edition, "kjv");
  assert.equal(corpus.revision, pin.revision);
  assert.equal(corpus.manifestSha256, pin.manifestSha256);
  const manifest = JSON.parse((await readAsset(`scripture/kjv/${pin.revision}/manifest.json`)).toString("utf8"));
  assert.deepEqual(corpus.metadata, manifest.metadata);
  assert.equal(corpus.verses.length, 31_102);
  assert.equal(corpus.verses[0][0], "GEN.1.1");
  assert.equal(corpus.verses.at(-1)[0], "REV.22.21");

  const examples = [
    ["grace", 159, "GEN.6.8"],
    ["In the beginning", 17, "GEN.1.1"],
    ["born again", 3, "JHN.3.3"],
    ["thou", 3881, "GEN.2.16"],
    ["zzzx-no-verse", 0, undefined],
  ];
  for (const [query, count, first] of examples) {
    const hits = searchScriptureText(corpus, query);
    assert.equal(hits.length, count, query);
    assert.equal(hits[0]?.reference, first, query);
  }

  await assert.rejects(buildKjvSearchCorpus(pin, async name => {
    const asset = await readAsset(name);
    if (name.endsWith("/GEN/001.json")) asset[0] ^= 1;
    return asset;
  }), /Could not verify KJV GEN\.1: data-mismatch/u);
});
