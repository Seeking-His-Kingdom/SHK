import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";
import { createScriptureLookup } from "../../app/shared/scripture/lookup.ts";
import {
  changeSplitSide, comparisonAnchors, nativeReferences, readSplitColumn,
  splitPair, supportsSplitEdition, verifiedSplitEdition,
} from "../../app/shared/scripture/split-verse-pairs.ts";

const read = path => readFile(new URL("../../staging-assets/" + path, import.meta.url));
const { editions } = JSON.parse(await read("scripture/index.json"));
const verified = editions.filter(verifiedSplitEdition);
const catalogs = new Map(await Promise.all(verified.map(async ({ id, revision }) => {
  const manifest = JSON.parse(await read("scripture/" + id + "/" + revision + "/manifest.json"));
  return [id, { lookup: createScriptureLookup(manifest, read), manifest }];
})));

test("only verified editions with shared coverage can be compared", () => {
  assert.deepEqual([...catalogs.keys()].sort(), ["asv", "bbe", "bsb", "grctr", "kjv", "web", "wlc"]);
  assert.equal(verifiedSplitEdition({ ...verified[0], revision: "changed" }), false);
  for (const book of ["GEN", "JHN"]) {
    assert.equal(supportsSplitEdition("grclxx", book), false);
    assert.equal(supportsSplitEdition("lxx2012", book), false);
    assert.equal(supportsSplitEdition("grctr", book), book === "JHN");
    assert.equal(supportsSplitEdition("wlc", book), book === "GEN");
  }
  assert.deepEqual(splitPair("JHN", "web"), { left: "web", right: "grctr" });
  assert.deepEqual(splitPair("GEN", "bbe"), { left: "bbe", right: "wlc" });
  assert.deepEqual(splitPair("GEN", "wlc"), { left: "wlc", right: "kjv" });
  assert.deepEqual(splitPair("GEN", "kjv", "grclxx", "grctr"), { left: "kjv", right: "wlc" });
  assert.deepEqual(changeSplitSide(splitPair("JHN", "web"), "right", "web"), { left: "grctr", right: "web" });
});

test("relocations, omissions, shared verses and Hebrew chapter boundaries stay distinct", async () => {
  assert.deepEqual(nativeReferences("web", "ROM.16.25"), ["ROM.14.24"]);
  assert.deepEqual(comparisonAnchors("web", "ROM.14.24"), ["ROM.16.25"]);
  assert.deepEqual(nativeReferences("wlc", "NEH.7.68"), []);
  assert.deepEqual(nativeReferences("wlc", "NUM.26.1"), ["NUM.25.19", "NUM.26.1"]);
  assert.deepEqual(comparisonAnchors("wlc", "ISA.63.19"), ["ISA.63.19", "ISA.64.1"]);
  const column = async (id, ref) => readSplitColumn(catalogs.get(id), (await catalogs.get("kjv").lookup.getChapter(ref)).value);
  assert.equal((await column("bsb", "REV.13")).cells[0].context, "REV.12.17");
  assert.equal((await column("bbe", "ACT.8")).cells[36].gap, "marker-only");
  assert.equal((await column("bsb", "ACT.8")).cells[36].gap, "missing-verse");
  assert.ok((await column("asv", "ACT.8")).cells[36].readings[0].verse.notes.length);
  const psalm = await column("wlc", "PSA.51");
  assert.equal(psalm.headings.length, 2);
  assert.equal(psalm.cells[0].readings[0].verse.label, "3");
});

test("every comparison row resolves against the shipped text or a recorded gap", async () => {
  const kjv = catalogs.get("kjv");
  const counts = Object.fromEntries(verified.map(({ id }) => [id, 0]));
  let headings = 0;
  for (const book of kjv.manifest.bookOrder) {
    const available = verified.filter(({ id }) => supportsSplitEdition(id, book));
    for (const { number } of kjv.manifest.books[book].chapters) {
      const { value: chapter } = await kjv.lookup.getChapter(book + "." + number);
      await Promise.all(available.map(async ({ id }) => {
        const result = await readSplitColumn(catalogs.get(id), chapter);
        assert.equal(result.cells.length, chapter.verses.length);
        headings += result.headings.length;
        result.cells.forEach(({ readings, gap }, i) => {
          if (gap) return;
          counts[id]++;
          const anchor = book + "." + number + "." + chapter.verses[i].label;
          for (const row of readings) {
            const ref = row.book + "." + row.chapter + "." + row.verse.label;
            assert.ok(comparisonAnchors(id, ref).includes(anchor), id + " " + anchor + " via " + ref);
          }
        });
      }));
    }
  }
  assert.equal(headings, 67);
  assert.deepEqual(counts, { kjv: 31102, web: 31098, asv: 31086, bsb: 31086, bbe: 31067, grctr: 7957, wlc: 23144 });
});
