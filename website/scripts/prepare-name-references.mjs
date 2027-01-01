// Offline only. Run from website with the archived source or pass its references.csv path.
// Keep the opening chart separate from the optional chapter breakdown.
import process from "node:process";
import console from "node:console";
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { kjvSearchSource, buildKjvSearchCorpus } from "./kjv-search-corpus.ts";
import { bibleBookSections } from "../app/shared/scripture/book-catalog.ts";

const source = "c3a257e4ea745b9ea52423a51f5bbecb4950671a:tools/most-mentioned/data/references.csv";
const csv = process.argv[2] ? await readFile(process.argv[2], "utf8") :
  execFileSync("git", ["show", source], { encoding: "utf8" });
const local = path => readFile("./staging-assets/" + path);
const { pin } = kjvSearchSource(JSON.parse(await local("scripture/index.json")));
const { verses } = JSON.parse(await buildKjvSearchCorpus(pin, local));
const index = new Map(verses.map(([id, text], order) => [id, { order, text }]));
const ranks = JSON.parse(await readFile("../tools/most-mentioned/data/names.json"));
const names = new Map(ranks.map(row => [row.name, new Map()]));
const [header, ...rows] = csv.trim().split(/\r?\n/);
assert.equal(header, "name,verse,mentions");
const normalize = s => s.toLowerCase().replaceAll("æ", "ae").replace(/[^a-z]/g, "");
const seen = new Set();
for (const row of rows) {
  const [, name, book, verse, count] = /^([^,]+),(\w{3}) (\d+:\d+),([1-9]\d*)$/.exec(row) ?? [];
  const id = book + "." + verse?.replace(":", ".");
  const hit = index.get(id);
  const books = names.get(name);
  assert(hit && books && !seen.has(name + id), row);
  seen.add(name + id);
  // Check the transcription against the edition. Keep the source's identity
  // decisions (e.g. the person Israel) rather than counting raw substrings.
  assert(normalize(hit.text).split(normalize(name)).length - 1 >= Number(count), row);
  const prior = books.get(book);
  const first = !prior || hit.order < prior.order ? { order: hit.order, verse } : prior;
  const chapters = prior?.chapters ?? new Map();
  const [chapter, number] = verse.split(":").map(Number);
  const previous = chapters.get(chapter);
  chapters.set(chapter, [(previous?.[0] ?? 0) + Number(count), Math.min(number, previous?.[1] ?? number)]);
  books.set(book, { ...first, mentions: (prior?.mentions ?? 0) + Number(count), chapters });
}

const canon = bibleBookSections.flatMap(section => section.books.map(b => b.id));
const profiles = [];
const details = {};
for (const { rank, name, mentions } of ranks) {
  const books = names.get(name);
  const distribution = {};
  let total = 0;
  for (const book of canon) {
    const entry = books.get(book);
    if (!entry) continue;
    total += entry.mentions;
    distribution[book] = [entry.mentions, entry.verse];
    if (rank <= 100 && books.size >= 3) {
      // Each populated chapter stores its number, mention count and first matching verse.
      const chapters = [...entry.chapters].sort(([a], [b]) => a - b);
      details[name + "." + book] = chapters.map(([chapter, pair]) => [chapter, ...pair]);
    }
  }
  assert.equal(total, mentions, name);
  if (rank <= 100) profiles.push({ rank, name, distribution });
}
const data = "[\n" + profiles.map(p => "  " + JSON.stringify(p)).join(",\n") + "\n]\n";
await writeFile("app/games/nameReferences.json", data);
await writeFile("app/games/nameChapters.json", JSON.stringify(details).replaceAll("]],", "]],\n") + "\n");
console.log("Checked", rows.length, "references for", names.size, "names. Wrote", profiles.length, "profiles in", data.length, "characters.");
