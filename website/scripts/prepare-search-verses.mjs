import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { URL } from "node:url";
import process from "node:process";
import console from "node:console";
import { kjvSearchSource, buildKjvSearchCorpus } from "./kjv-search-corpus.ts";
import { bibleBookSections } from "../app/shared/scripture/book-catalog.ts";
import { address, revision, selections } from "../app/games/verseSelections.ts";
import { boards, versePool } from "../app/games/wordGrid.ts";

// Run from website/ with node scripts/prepare-search-verses.mjs [--check].
// Preserve the complete curated passage, omitting only paragraph markers.
const local = path => readFile(new URL("../staging-assets/" + path, import.meta.url));
const { pin } = kjvSearchSource(JSON.parse(await local("scripture/index.json")));
assert.equal(pin.revision, revision("kjv"));
const verses = new Map(JSON.parse(await buildKjvSearchCorpus(pin, local)).verses);
const names = new Map(bibleBookSections.flatMap(section => section.books.map(b => [b.id, b.name])));
const passages = selections("kjv", "Key Verses", "All").map(({ id }) => {
  const { book, chapter, verse, endVerse } = address(id);
  const lines = [];
  for (let n = verse; n <= (endVerse ?? verse); n++) {
    const line = verses.get([book, chapter, n].join("."));
    assert(line, id);
    lines.push(line.replace(/¶\s*/gu, "").trim());
  }
  assert(names.has(book), book);
  const reference = names.get(book) + " " + chapter + ":" + verse + (endVerse ? "–" + endVerse : "");
  return { reference, text: lines.join(" ") };
});

const eligible = passages.filter(({ text }) => {
  const words = versePool(text);
  return boards.some(b => words.filter(w => w.length <= b.size).length >= b.count);
});
assert(eligible.length);
const path = new URL("../app/games/searchVerses.json", import.meta.url);
const output = JSON.stringify(eligible, null, 2) + "\n";
if (process.argv.includes("--check")) {
  assert.equal((await readFile(path, "utf8")).replaceAll("\r\n", "\n"), output, "Refresh the Word Search passages");
} else {
  await writeFile(path, output);
}
console.log(eligible.length + " complete Key Verses passages from KJV " + pin.revision);
