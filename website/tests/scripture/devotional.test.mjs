import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { URL } from "node:url";
import kjvBooks from "../../app/data/kjv-chapter-lengths.v1.json" with { type: "json" };
import test from "node:test";
import { devotionalDate, devotionalPlan, devotionalSearch } from "../../app/shared/scripture/devotional.ts";
import { createScriptureLookup } from "../../app/shared/scripture/lookup.ts";
import { readerLocation, readReaderPassages, verseAddress } from "../../app/shared/scripture/reader-location.ts";

test("today follows Central time, shared devotional dates stay fixed and February 29 is a catch-up day", () => {
  const today = "2028-02-29";
  assert.equal(devotionalSearch(), "?mode=devotional");
  assert.equal(devotionalSearch(today), "?mode=devotional&date=2028-02-29");
  assert.equal(devotionalDate(null, today), today);
  assert.equal(devotionalDate("2027-02-29", today), today);
  assert.equal(devotionalDate("2027-03-28", today), "2027-03-28");
  assert.equal(devotionalPlan("2028-02-28").day, 59);
  assert.deepEqual(devotionalPlan(today).passages, []);
  assert.equal(devotionalPlan("2028-03-01").day, 60);
});

test("January 1 preserves the order, multi-chapter boundaries and external KJV chapter links", () => {
  const plan = devotionalPlan("2027-01-01");
  assert.deepEqual(plan.passages.map(readerLocation), ["GEN.1.1-2.25", "MAT.1.1-25", "PSA.1.1-6", "PRO.1.1-2"]);
  assert.deepEqual(plan.chapters.slice(0, 2).map(c => c.reference), ["Genesis 1:1–31", "Genesis 2:1–25"]);
});

test("the September 25 reading and its external link include the closing verse of 2 Corinthians", () => {
  const plan = devotionalPlan("2027-09-25");
  assert.ok(plan.references.includes("2 Corinthians 13:1–14"));
  assert.ok(plan.chapters.some(c => c.youVersion.endsWith("/2CO.13.1-14.KJV")));
});

test("all 365 readings cover every verse of the shipped KJV exactly once", async () => {
  const read = path => readFile(new URL("../../staging-assets/" + path, import.meta.url));
  const { editions } = JSON.parse(await read("scripture/index.json"));
  const kjv = editions.find(item => item.id === "kjv");
  const manifest = JSON.parse(await read("scripture/kjv/" + kjv.revision + "/manifest.json"));
  const lookup = createScriptureLookup(manifest, read);
  const references = new Set();
  const remaining = new Set();
  for (const { id, chapterLengths } of Object.values(kjvBooks)) {
    chapterLengths.forEach((length, i) => {
      for (let v = 1; v <= length; v++) remaining.add(`${id}.${i + 1}.${v}`);
    });
  }
  for (let day = 1; day <= 365; day++) {
    const date = new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10);
    const plan = devotionalPlan(date);
    assert.equal(plan.day, day);
    assert.ok(plan.passages.length > 0);
    const readings = await readReaderPassages({ lookup }, plan.passages);
    assert.equal(readings.length, plan.references.length);
    let chapters = 0;
    for (const { passage, result } of readings) {
      const ref = readerLocation(passage);
      references.add(ref);
      assert.ok(result.ok, date + " " + ref + " " + result.status);
      for (const verse of result.value) {
        const address = verseAddress(verse);
        assert.ok(remaining.delete(address), date + " repeated or unexpected verse " + address);
      }
      assert.equal(verseAddress(result.value[0]), ref.split("-")[0]);
      assert.equal(verseAddress(result.value.at(-1)), [passage.book, passage.endChapter ?? passage.chapter, passage.endVerse ?? passage.verse].join("."));
      chapters += Number(passage.endChapter ?? passage.chapter) - Number(passage.chapter) + 1;
    }
    assert.equal(plan.chapters.length, chapters, date);
  }
  assert.equal(remaining.size, 0, "Missing verses: " + [...remaining].slice(0, 10).join(", "));
  assert.ok(references.has("3JN.1.13-14"));
  assert.ok(references.has("REV.13.1-18"));
});
