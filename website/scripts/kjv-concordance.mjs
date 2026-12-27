import console from "node:console";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL, URL } from "node:url";
import assert from "node:assert/strict";

const hash = value => createHash("sha256").update(value).digest("hex");
const json = (value, indent) => JSON.stringify(value, null, indent) + "\n";

export function buildKjvConcordance(language, layer, wordLinksSha256, annotations) {
  assert(language === "greek" || language === "hebrew", "Unsupported concordance language");
  const folder = "scripture/strongs/kjv-" + language + "-concordance/v1/";
  const pinName = "kjv-" + language + "-concordance.json";
  const strongsId = language === "greek" ? /^G\d{4}$/u : /^H\d{4}$/u;
  const shards = new Map();
  let occurrences = 0;
  let verseLinks = 0;
  let terms = 0;

  // Annotation chapters are in KJV book and chapter order. Verse labels retain the reading edition's addresses.
  for (const { book, chapter, verses } of annotations) {
    for (const [verse, spans] of Object.entries(verses)) {
      const counts = new Map();
      for (const { ids } of spans) {
        for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
      }
      for (const [id, count] of counts) {
        assert.match(id, strongsId);
        const key = id.slice(1, 3);
        if (!shards.has(key)) shards.set(key, new Map());
        const entries = shards.get(key);
        if (!entries.has(id)) {
          entries.set(id, { occurrences: 0, verses: [] });
          terms++;
        }
        const entry = entries.get(id);
        entry.occurrences += count;
        entry.verses.push([book, chapter, verse, count]);
        occurrences += count;
        verseLinks++;
      }
    }
  }

  const files = new Map();
  const assets = {};
  for (const [key, records] of [...shards].sort(([left], [right]) => left.localeCompare(right, "en"))) {
    const path = folder + key + ".json";
    const entries = [...records].sort(([left], [right]) => left.localeCompare(right, "en"));
    const contents = "{\n" + entries.map(([id, entry]) => "  " + JSON.stringify(id) + ": " + JSON.stringify(entry)).join(",\n") + "\n}\n";
    files.set(path, contents);
    assets[key] = { path, sha256: hash(contents) };
  }
  const { edition, revision, readingManifestSha256, source } = layer;
  const path = folder + "index.json";
  const contents = json({
    format: 1, edition, revision, readingManifestSha256, wordLinksSha256,
    source, terms, occurrences, verseLinks, shards: assets
  }, 2);
  files.set(path, contents);
  const pin = { path, sha256: hash(contents), edition, revision, wordLinksSha256, terms, occurrences, verseLinks, shardCount: shards.size };
  return { pinName, pin, files };
}

async function generate(language) {
  const root = fileURLToPath(new URL("../staging-assets/", import.meta.url));
  const readPinned = async ({ path, sha256 }) => {
    const bytes = await readFile(join(root, path));
    assert.equal(hash(bytes), sha256, "Changed word-link input: " + path);
    return JSON.parse(bytes);
  };
  const pin = JSON.parse(await readFile(join(root, "kjv-" + language + "-strongs.json"), "utf8"));
  const layer = await readPinned(pin);
  const paths = Object.values(layer.chapters);
  const annotations = [];
  for (let start = 0; start < paths.length; start += 64) {
    annotations.push(...await Promise.all(paths.slice(start, start + 64).map(readPinned)));
  }
  const concordance = buildKjvConcordance(language, layer, pin.sha256, annotations);
  if (pin.idCount !== undefined) assert.equal(concordance.pin.terms, pin.idCount);
  assert(concordance.pin.occurrences >= pin.spanCount, "Concordance lost annotated word spans");
  for (const [key, contents] of concordance.files) {
    const path = join(root, key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, contents);
  }
  await writeFile(join(root, concordance.pinName), json(concordance.pin, 2));
  console.log(JSON.stringify(concordance.pin));
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await generate(process.argv[2] ?? "hebrew");
}
