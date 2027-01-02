import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";
import { dailyEdition, dailyEditions } from "../../app/shared/scripture/daily-edition.ts";
import { parseCitations, loadReading } from "../../app/shared/scripture/citation.ts";
import { createScriptureLookup } from "../../app/shared/scripture/lookup.ts";
import { bookNamesFromManifest } from "../../app/shared/scripture/preview-references.ts";
import { nativeReferences, verifiedSplitEdition } from "../../app/shared/scripture/split-verse-pairs.ts";
import { devotionalPlan, devotionalSearch } from "../../app/shared/scripture/devotional.ts";
import { readReaderPassages } from "../../app/shared/scripture/reader-location.ts";
import { devotionalProviders } from "../../app/shared/scripture/external-study-links.ts";

const read = path => readFile(new URL("../../staging-assets/" + path, import.meta.url));
const index = JSON.parse(await read("scripture/index.json"));
const { versesByDate } = JSON.parse(await read(index.selections.path));

test("Daily accepts only full editions, defaulting to KJV for an absent or stale preference", () => {
  for (const id of [null, "", "wlc", "grctr", "grclxx", "lxx2012", "constructor"]) assert.equal(dailyEdition(id), "kjv");
  for (const id of Object.keys(dailyEditions)) assert.equal(dailyEdition(id), id);
});

test("external devotional links use verified editions or labeled KJV across all nine source editions", () => {
  for (const { id } of index.editions) {
    const { gateway, blueLetter, youVersion } = devotionalProviders(id);
    assert.equal(gateway, id === "asv" ? "ASV" : "KJV");
    assert.equal(blueLetter, ["asv","bbe"].includes(id) ? id.toUpperCase() : "KJV");
    const [version, code] = id === "asv" ? [12, "ASV"] : id === "bsb" ? [3034, "BSB"] : [1, "KJV"];
    assert.deepEqual(youVersion, { version, code });
    const plan = devotionalPlan("2027-01-01", dailyEdition(id));
    assert.equal(plan.chapters[0].youVersion, `https://www.bible.com/bible/${version}/GEN.1.1-31.${code}`);
  }
  const fallback = devotionalPlan("2027-01-26", "bsb");
  assert.equal(fallback.providers.youVersion.code, "KJV");
  assert.ok(fallback.chapters.every(c => c.youVersion.endsWith(".KJV")));
});

test("devotional links retain date and edition, with explicit KJV fallback for moved or omitted verses", () => {
  assert.equal(devotionalSearch("2027-01-01","asv"), "?mode=devotional&date=2027-01-01&edition=asv");
  for (const [id,date] of [["web","2027-08-26"], ["bsb","2027-01-26"]]) {
    const plan = devotionalPlan(date, id);
    assert.equal(plan.edition, "kjv");
    assert.equal(plan.requested, id);
    assert.match(plan.notice, /KJV/);
    assert.deepEqual(plan.passages, devotionalPlan(date).passages);
  }
  assert.equal(devotionalPlan("2028-02-29", "asv").notice, undefined);
});

test("every devotional popup matches the full reader in each offered edition", async () => {
  const catalogs = new Map();
  for (const id of Object.keys(dailyEditions)) {
    const { revision } = index.editions.find(e => e.id === id);
    const manifest = JSON.parse(await read("scripture/" + id + "/" + revision + "/manifest.json"));
    catalogs.set(id, { lookup: createScriptureLookup(manifest, read), bookNames: bookNamesFromManifest(manifest) });
  }
  for (const [id, expected] of Object.entries({ kjv: 0, web: 5, bbe: 25, asv: 15, bsb: 15 })) {
    let fallbacks = 0;
    for (let day = 1; day <= 365; day++) {
      const date = new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10);
      const plan = devotionalPlan(date, id);
      if (plan.notice) fallbacks++;
      const catalog = catalogs.get(plan.edition);
      const readings = await readReaderPassages(catalog, plan.passages);
      assert.equal(readings.length, plan.references.length);
      for (const [i, { result }] of readings.entries()) {
        const source = plan.references[i];
        const context = id + " " + date + " " + source;
        assert.ok(result.ok && result.value.length, context);
        const selection = parseCitations(source, plan.edition.toUpperCase());
        assert.ok(selection, context);
        const popup = await loadReading(catalog, selection);
        assert.deepEqual(popup.groups.flatMap(group => group.verses), result.value.map(row => row.verse), context);
      }
    }
    assert.equal(fallbacks, expected, id);
  }
});

for (const id of Object.keys(dailyEditions)) {
  test(id + " has each pilot verse and opens all Daily chapters in their own edition", async () => {
    const pin = index.editions.find(e => e.id === id);
    assert.ok(verifiedSplitEdition(pin));
    const manifest = JSON.parse(await read("scripture/" + id + "/" + pin.revision + "/manifest.json"));
    const lookup = createScriptureLookup(manifest, read);
    const catalog = { lookup, bookNames: bookNamesFromManifest(manifest) };
    for (const { id: address } of Object.values(versesByDate)) {
      assert.deepEqual(nativeReferences(id, address), [address]);
      const result = await lookup.getVerse(address);
      assert.ok(result.ok && result.value.verse.text.trim(), address);
    }
    for (const [book, code, count] of [["Psalm", "PSA", 150], ["Proverbs", "PRO", 31]]) {
      for (let i = 1; i <= count; i++) {
        const { groups, query } = await loadReading(catalog, parseCitations(book + " " + i, id.toUpperCase()));
        assert.equal(query.get("edition"), id);
        assert.equal(query.get("ref"), code + "." + i);
        assert.ok(groups[0].verses.length > 0);
      }
    }
  });
}
