import assert from "node:assert/strict";
import test from "node:test";
import { excerptVerse, readerLocation, selectedExcerptPassages, selectedRows, verseAddress } from "../../app/shared/scripture/reader-location.ts";

test("search and popup selections share only visible verses, in display order, once each", () => {
  const rows = ["MAT.2.1", "MAT.2.2", "MAT.2.9", "MAT.2.10", "MAT.2.9", "LUK.2.1"].map(address => excerptVerse(address, "Text"));
  const selected = selectedRows(rows, new Set(["LUK.2.1", "MAT.2.9", "MAT.2.1", "MAT.2.2", "MRK.1.1"]));
  assert.deepEqual(selected.map(verseAddress), ["MAT.2.1", "MAT.2.2", "MAT.2.9", "LUK.2.1"]);
  assert.deepEqual(selectedExcerptPassages(selected).map(readerLocation), ["MAT.2.1-2", "MAT.2.9", "LUK.2.1"]);
  assert.deepEqual(selectedRows(rows, new Set()), []);
});

test("a single search hit keeps its exact text and address for study", () => {
  const verse = excerptVerse("JHN.3.16", "¶ For God so loved");
  assert.deepEqual(verse, { book: "JHN", chapter: 3, verse: { label: "16", covers: ["16"], text: "¶ For God so loved" } });
  assert.throws(() => excerptVerse("JHN.3", "Text"), /Invalid verse/);
  assert.throws(() => excerptVerse("JHN.3.16-19", "Text"), /Invalid verse/);
});
