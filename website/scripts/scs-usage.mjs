import assert from "node:assert/strict";
import console from "node:console";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL, URL } from "node:url";

export const scsUsagePinName = "scs-usage.json";
const folder = "scripture/strongs/scs/v1/";
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const json = value => JSON.stringify(value, null, 2) + "\n";
const asset = ({ path, sha256 }) => ({ path, sha256 });

export function summarizeScsEntry({ occurrences, verses }, chapters) {
  const byBook = new Map();
  const references = new Set();
  let count = 0;
  for (const [book, chapter, verse, tags] of verses) {
    assert(chapters.get(book)?.has(chapter), "Unknown KJV chapter in SCS: " + book + "." + chapter);
    assert(typeof verse === "string" && /^[1-9]\d*[a-z]*$/u.test(verse), "Invalid KJV verse label in SCS");
    assert(Number.isSafeInteger(tags) && tags > 0, "Invalid KJV tag count in SCS");
    const reference = `${book}.${chapter}.${verse}`;
    assert(!references.has(reference), "Duplicate SCS verse reference: " + reference);
    references.add(reference);
    const row = byBook.get(book) ?? [book, 0, 0, chapter, verse];
    row[1] += tags;
    row[2]++;
    byBook.set(book, row);
    count += tags;
  }
  assert(verses.length && count === occurrences, "Unexpected SCS occurrence total");
  return [...chapters.keys()].flatMap(book => byBook.has(book) ? [byBook.get(book)] : []);
}

// The concordance has already grouped all tags by verse in KJV reading order.
// In each book, retain its first linked verse with the two independent counts.
export async function buildScsUsage(readPin, readAsset) {
  const pinned = async ({ path, sha256: expected }) => {
    const bytes = await readAsset(path);
    assert.equal(sha256(bytes), expected, "Changed SCS input: " + path);
    return JSON.parse(bytes);
  };
  const kjv = await readPin("kjv.json");
  const reading = { path: `scripture/kjv/${kjv.revision}/manifest.json`, sha256: kjv.manifestSha256 };
  const manifest = await pinned(reading);
  assert.equal(manifest.edition, "kjv");
  assert.equal(manifest.revision, kjv.revision);
  const chapters = new Map(manifest.bookOrder.map(book => [book, new Set(manifest.books[book].chapters.map(chapter => chapter.number))]));
  assert.equal(chapters.size, Object.keys(manifest.books).length);

  const files = new Map();
  const sources = { reading, dictionaries: {}, concordances: {}, wordLinks: {} };
  const languages = {};
  for (const [language, idPrefix] of [["greek", "G"], ["hebrew", "H"]]) {
    const [dictionaryPin, concordancePin, linksPin] = await Promise.all([
      readPin(`strongs-${language}.json`), readPin(`kjv-${language}-concordance.json`), readPin(`kjv-${language}-strongs.json`),
    ]);
    const [dictionary, concordance] = await Promise.all([pinned(dictionaryPin), pinned(concordancePin)]);
    assert.equal(concordance.edition, manifest.edition);
    assert.equal(concordance.revision, manifest.revision);
    assert.equal(concordance.readingManifestSha256, reading.sha256);
    assert.equal(concordance.wordLinksSha256, linksPin.sha256);
    sources.dictionaries[language] = asset(dictionaryPin);
    sources.concordances[language] = asset(concordancePin);
    sources.wordLinks[language] = asset(linksPin);

    const entries = new Map();
    let taggedOccurrences = 0;
    let linkedVerses = 0;
    for (const [key, pin] of Object.entries(concordance.shards)) {
      assert(/^\d{2}$/u.test(key), "Invalid SCS shard: " + key);
      const shard = await pinned(pin);
      for (const [id, record] of Object.entries(shard)) {
        assert(/^[GH]\d{4}$/u.test(id) && id.startsWith(idPrefix + key), "Unexpected SCS Strong’s ID: " + id);
        assert(dictionary.entries[id]?.lemma_unicode?.trim() && !entries.has(id), "Invalid or duplicate SCS headword: " + id);
        const usage = summarizeScsEntry(record, chapters);
        entries.set(id, usage);
        taggedOccurrences += usage.reduce((total, row) => total + row[1], 0);
        linkedVerses += usage.reduce((total, row) => total + row[2], 0);
      }
    }
    assert.deepEqual([entries.size, taggedOccurrences, linkedVerses], [concordance.terms, concordance.occurrences, concordance.verseLinks]);
    const lexiconEntries = Object.values(dictionary.entries).filter(entry => entry.lemma_unicode?.trim()).length;
    const entryLines = [...entries].sort(([left], [right]) => left.localeCompare(right, "en"))
      .map(([id, rows]) => `  ${JSON.stringify(id)}: ${JSON.stringify(rows)}`);
    const path = folder + language + ".json";
    const body = "{\n" + entryLines.join(",\n") + "\n}\n";
    files.set(path, body);
    languages[language] = { path, sha256: sha256(body), lexiconEntries, linkedEntries: entries.size, taggedOccurrences, linkedVerses };
  }

  const payload = {
    format: 1, edition: manifest.edition, readingRevision: manifest.revision, sources, languages,
    bookRowFields: ["book", "taggedOccurrences", "linkedVerses", "exampleChapter", "exampleVerse"],
  };
  const revision = "v1-" + sha256(JSON.stringify(payload)).slice(0, 24);
  const indexPath = folder + "index.json";
  const body = json({ ...payload, revision });
  files.set(indexPath, body);
  return { files, pin: { path: indexPath, sha256: sha256(body), revision }, languages };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const root = fileURLToPath(new URL("../staging-assets/", import.meta.url));
  const read = file => readFile(join(root, file));
  const result = await buildScsUsage(async file => JSON.parse(await read(file)), read);
  result.files.set(scsUsagePinName, json(result.pin));
  for (const [file, contents] of result.files) {
    if (process.argv.includes("--check")) {
      assert.equal((await read(file)).toString("utf8"), contents, "SCS asset differs from a fresh build: " + file);
      continue;
    }
    const output = join(root, file);
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, contents);
  }
  console.log(JSON.stringify({ ...result.pin, languages: result.languages }));
}
