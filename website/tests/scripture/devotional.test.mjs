import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { URL, URLSearchParams } from "node:url";
import kjvBooks from "../../app/data/kjv-chapter-lengths.v1.json" with { type: "json" };
import test from "node:test";
import { devotionalDate, devotionalPlan, devotionalReaderPlan, devotionalSearch } from "../../app/shared/scripture/devotional.ts";
import { dailyEditions } from "../../app/shared/scripture/daily-edition.ts";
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

test("the reader appends only SHK's scheduled chapters, including on catch-up days", () => {
  const reader = date => devotionalReaderPlan(date, "web", null);
  assert.deepEqual(reader("2027-01-01").references, ["Genesis 1:1–2:25", "Matthew 1:1–25", "Psalm 65", "Proverbs 1"]);
  assert.deepEqual(reader("2026-12-31").references, [...devotionalPlan("2026-12-31").references, "Proverbs 31"]);
  assert.equal(reader("2027-03-28").references.at(-2), "Psalm 1");
  assert.equal(reader("2027-08-24").references.at(-2), "Psalm 150");
  assert.equal(reader("2027-08-25").references.at(-2), "Psalm 1");
  assert.equal(reader("2027-12-19").references.length, 6);
  assert.deepEqual(reader("2028-02-29").references, ["Psalm 39", "Proverbs 29"]);
  assert.equal(reader("2028-02-29").day, undefined);
  assert.deepEqual(reader("2024-02-29").references, ["Proverbs 29"]);
});

test("reading links keep the chosen edition and only the affected range falls back to KJV", () => {
  const date = "2027-08-26";
  for (const value of [null, "", "-1", "0", "1.5", "0x2", "2a", "6", "1000"]) {
    assert.equal(devotionalReaderPlan(date, "web", value).active, 0);
  }
  const plan = devotionalReaderPlan(date, "web", "2");
  assert.equal(plan.edition, "kjv");
  assert.equal(plan.requested, "web");
  assert.match(plan.notice, /Romans 16:17–27.*KJV.*WEB/);
  assert.equal(devotionalSearch(date, plan.requested, plan.active), "?mode=devotional&date=2027-08-26&edition=web&reading=2");
  assert.equal(devotionalReaderPlan(date, "web", "3").edition, "web");
  assert.equal(devotionalReaderPlan(date, "web", "3").notice, undefined);
  assert.equal(devotionalReaderPlan(date, "web", "4").edition, "web");
  assert.equal(devotionalReaderPlan(date, "web", "5").edition, "web");
});

test("every reader tab opens by itself across the year in all Daily editions", async () => {
  const read = path => readFile(new URL("../../staging-assets/" + path, import.meta.url));
  const { editions } = JSON.parse(await read("scripture/index.json"));
  const catalogs = new Map();
  for (const id of Object.keys(dailyEditions)) {
    const { revision } = editions.find(e => e.id === id);
    const manifest = JSON.parse(await read(`scripture/${id}/${revision}/manifest.json`));
    catalogs.set(id, { lookup: createScriptureLookup(manifest, read) });
  }
  for (let day = 1; day <= 365; day++) {
    const date = new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10);
    for (const id of catalogs.keys()) {
      const combined = devotionalPlan(date, id);
      let fallback = false;
      for (let i = 0; i < combined.passages.length + 2; i++) {
        const link = new URLSearchParams(devotionalSearch(date, id, i));
        const tab = devotionalReaderPlan(date, id, link.get("reading"));
        assert.equal(tab.active, i);
        assert.equal(tab.references.length, combined.passages.length + 2);
        if (i < combined.passages.length) assert.deepEqual(tab.passage, combined.passages[i]);
        else {
          assert.equal(tab.passage.book, i === combined.passages.length ? "PSA" : "PRO");
          assert.equal(tab.edition, id);
        }
        if (tab.edition !== id) {
          assert.ok(tab.notice);
          assert.equal(tab.edition, "kjv");
          fallback = true;
        }
        const [entry] = await readReaderPassages(catalogs.get(tab.edition), [tab.passage]);
        assert.ok(entry.result.ok && entry.result.value.some(v => v.verse.text), `${id} ${date} ${tab.references[i]}`);
      }
      assert.equal(fallback, combined.edition !== id, `${date} ${id}`);
    }
  }
});

test("January 1 preserves the order, multi-chapter boundaries and external KJV chapter links", () => {
  const plan = devotionalPlan("2027-01-01");
  assert.deepEqual(plan.references, ["Genesis 1:1–2:25", "Matthew 1:1–25"]);
  assert.deepEqual(plan.passages.map(readerLocation), ["GEN.1.1-2.25", "MAT.1.1-25"]);
  assert.deepEqual(plan.chapters.map(c => c.reference), ["Genesis 1:1–31", "Genesis 2:1–25", "Matthew 1:1–25"]);
});

test("book transitions keep every devotional passage in order, even on a four-reading day", () => {
  assert.deepEqual(devotionalPlan("2027-12-19").references, [
    "Amos 9:11–15", "Obadiah 1:1–21", "Jonah 1:1–2:10", "Revelation 11:1–19",
  ]);
});

test("the September 25 reading and its external link include the closing verse of 2 Corinthians", () => {
  const plan = devotionalPlan("2027-09-25");
  assert.ok(plan.references.includes("2 Corinthians 13:1–14"));
  assert.ok(plan.chapters.some(c => c.youVersion.endsWith("/2CO.13.1-14.KJV")));
});

test("the 365 devotionals cover every KJV verse outside Psalms and Proverbs exactly once", async () => {
  const read = path => readFile(new URL("../../staging-assets/" + path, import.meta.url));
  const { editions } = JSON.parse(await read("scripture/index.json"));
  const kjv = editions.find(item => item.id === "kjv");
  const manifest = JSON.parse(await read("scripture/kjv/" + kjv.revision + "/manifest.json"));
  const lookup = createScriptureLookup(manifest, read);
  const references = new Set();
  const remaining = new Set();
  for (const { id, chapterLengths } of Object.values(kjvBooks)) {
    if (id === "PSA" || id === "PRO") continue;
    chapterLengths.forEach((length, i) => {
      for (let v = 1; v <= length; v++) remaining.add(`${id}.${i + 1}.${v}`);
    });
  }
  for (let day = 1; day <= 365; day++) {
    const date = new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10);
    const plan = devotionalPlan(date);
    assert.equal(plan.day, day);
    assert.ok(plan.passages.length >= 2);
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
