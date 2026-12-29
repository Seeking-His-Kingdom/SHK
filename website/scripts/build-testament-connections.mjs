import assert from "node:assert/strict";
import console from "node:console";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import process from "node:process";
import { URL } from "node:url";
import { sourceNoteParts } from "../app/shared/scripture/source-notes.ts";
import { chapterAddress, passageRequest, readerLocation } from "../app/shared/scripture/reader-location.ts";
import { bibleBookSections } from "../app/shared/scripture/book-catalog.ts";
import { createScriptureLookup } from "../app/shared/scripture/lookup.ts";

const assets = new URL("../staging-assets/", import.meta.url);
const read = path => readFile(new URL(path, assets));
const index = JSON.parse(await read("scripture/index.json"));
const edition = index.editions.find(({ id }) => id === "web");
assert(edition, "WEB edition is missing");
const manifestBytes = await read(`scripture/web/${edition.revision}/manifest.json`);
assert.equal(createHash("sha256").update(manifestBytes).digest("hex"), edition.manifestSha256);
const manifest = JSON.parse(manifestBytes);
const lookup = createScriptureLookup(manifest, read);
const names = new Map(manifest.bookOrder.map(book => [book, manifest.books[book].name]));
const oldTestament = new Set(bibleBookSections.filter(section => section.testament === "old")
  .flatMap(section => section.books.map(book => book.id)));
const books = [];
const edges = new Map();

for (const book of manifest.bookOrder) {
  const { chapters, name } = manifest.books[book];
  books.push({ id: book, name, chapters: chapters.map(({ number }) => number), testament: oldTestament.has(book) ? "old" : "new" });
  for (const { number } of chapters) {
    const reading = await lookup.getChapter(`${book}.${number}`);
    assert(reading.ok, `WEB chapter unavailable: ${book}.${number}`);
    for (const verse of reading.value.verses) {
      if (!verse.text) continue;
      for (const note of verse.notes ?? []) {
        for (const { target } of sourceNoteParts(note.usfm, names)) {
          if (!target || oldTestament.has(book) === oldTestament.has(target.book)) continue;
          const result = await lookup.getPassage(passageRequest(target));
          if (!result.ok) continue;
          const from = readerLocation({ book, chapter: String(number), verse: verse.label });
          const to = readerLocation(target);
          if (from === to || (to === chapterAddress(target) && from.startsWith(to + "."))) continue;
          edges.set(from + ":" + to, [from, to]);
        }
      }
    }
  }
}

const artifact = JSON.stringify({ edition: "web", revision: edition.revision, books, edges: [...edges.values()] }) + "\n";
const output = new URL("../app/data/testament-connections.v1.json", import.meta.url);
if (process.argv.includes("--check")) {
  assert.equal(await readFile(output, "utf8"), artifact, "Regenerate the Testament Connections index");
} else {
  await writeFile(output, artifact);
}
console.log(`Verified ${edges.size} WEB connections across ${books.reduce((total, book) => total + book.chapters.length, 0)} chapters`);
