import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseInterlinearVerse } from "../app/shared/scripture/interlinear-alignment.ts";

const folder = "scripture/interlinear/v1/";

export async function addInterlinearAssets(website, article, checksums, editions) {
  const pin = JSON.parse(await readFile(join(website, "staging-assets", "interlinear.json"), "utf8"));
  function verifyAsset(asset, path) {
    assert.equal(asset.path, path);
    assert.match(asset.sha256, /^[a-f0-9]{64}$/u);
    const file = article(path);
    assert.equal(file?.sha256, asset.sha256, "Missing or changed Interlinear asset: " + path);
    checksums.set(path, asset.sha256);
    return JSON.parse(file.bytes.toString("utf8"));
  }

  const index = verifyAsset(pin, folder + "index.json");
  assert.equal(index.format, 1);
  assert.equal(index.offsetUnit, "utf16");
  assert.equal(index.sourceSha256, "36e49b37be42f19792ee2d35e0a93c6b62d5f29efc5e1733c4aa55377fae0115");
  assert.deepEqual(pin.referenceMap, index.referenceMap);
  const references = verifyAsset(index.referenceMap, folder + "reference-map.json");
  assert.equal(references.format, 1);
  assert.equal(references.kjvRevision, index.revisions.kjv);
  assert.equal(references.sourceProfileSha256, "8961bbfad9b867c4190fa86aedc6581292a245e6b1000421864e590379caf577");
  assert.equal(references.attribution.license, "CC BY-SA 4.0");
  assert.deepEqual(Object.keys(references.editionRules), ["web", "bsb", "grctr"]);
  for (const [id, rule] of Object.entries(references.editionRules)) {
    assert.equal(rule.revision, editions.find(edition => edition.id === id)?.revision);
  }
  assert.equal(references.editionRules.web.moves["ROM.14.24"], "ROM.16.25");
  assert.equal(references.editionRules.bsb.differences["REV.13.1"], "REV.12.17");

  function reading(id) {
    const edition = editions.find(item => item.id === id);
    assert.equal(edition.revision, index.revisions[id]);
    const file = article("scripture/" + id + "/" + edition.revision + "/manifest.json");
    assert.equal(file?.sha256, edition.manifestSha256);
    return JSON.parse(file.bytes.toString("utf8"));
  }
  const kjv = reading("kjv");
  const grctr = reading("grctr");
  assert.deepEqual(pin.books, grctr.bookOrder);
  const locations = grctr.bookOrder.flatMap(book => grctr.books[book].chapters.map(chapter => [book, chapter]));
  assert.deepEqual(Object.keys(index.chapters), locations.map(([book, info]) => book + "." + info.number));
  const counts = { verified: 0, partial: 0, unresolved: 0, groups: 0, links: 0 };
  for (const [book, greekChapter] of locations) {
    const { number } = greekChapter;
    const address = book + "." + number;
    const path = folder + book + "/" + String(number).padStart(3, "0") + ".json";
    const shard = verifyAsset(index.chapters[address], path);
    assert.equal(shard.address, address);
    const englishChapter = kjv.books[book].chapters.find(chapter => chapter.number === number);
    assert(englishChapter);
    const read = asset => {
      const file = article(asset.path);
      assert.equal(file?.sha256, asset.sha256);
      return JSON.parse(file.bytes.toString("utf8")).verses;
    };
    const english = read(englishChapter);
    const greek = read(greekChapter);
    assert.deepEqual(Object.keys(shard.verses), greek.map(verse => verse.label));
    for (const verse of greek) {
      const corresponding = english.find(item => item.label === verse.label);
      assert(corresponding);
      assert.deepEqual(corresponding.covers, [verse.label]);
      assert.deepEqual(verse.covers, [verse.label]);
      const aligned = parseInterlinearVerse(shard.verses[verse.label], corresponding.text, verse.text);
      assert(aligned, "Invalid Interlinear offsets at " + address + "." + verse.label);
      counts[aligned.state]++;
      counts.groups += aligned.groups.length;
      counts.links += aligned.groups.reduce((total, group) => total + group[1].length, 0);
    }
  }
  assert.deepEqual(counts, index.counts);
  assert.deepEqual(counts, { verified: 1226, partial: 6730, unresolved: 1, groups: 110327, links: 124299 });
}
