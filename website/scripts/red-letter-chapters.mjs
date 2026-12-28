import assert from "node:assert/strict";
import console from "node:console";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL, URL } from "node:url";
import { createScriptureLookup } from "../app/shared/scripture/lookup.ts";

export const redLetterChapterIndexPath = "scripture/red-letter-chapters.v1.json";

const editionIds = ["kjv", "web"];
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const serialize = (index) => JSON.stringify(index, null, 2) + "\n";

function splitsSurrogate(text, offset) {
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}

function hasMarkedSpeech(chapter, address) {
  let marked = false;
  for (const { label, text, styles = [] } of chapter.verses) {
    for (const { marker, start, end } of styles) {
      if (marker !== "wj") continue;
      // The shared lookup has already checked the offsets against the verse length.
      assert(start < end && !splitsSurrogate(text, start) && !splitsSurrogate(text, end) && text.slice(start, end).trim(),
        `Invalid speech span in ${chapter.edition} ${address}.${label}`);
      marked = true;
    }
  }
  return marked;
}

export async function buildRedLetterChapterIndex(release, readAsset) {
  const editions = [];
  for (const id of editionIds) {
    const pins = release.editions.filter((edition) => edition.id === id);
    assert.equal(pins.length, 1, "Expected one Scripture release entry for " + id);
    const { revision, manifestSha256, chapterCount } = pins[0];
    assert.match(revision, /^v1-[0-9a-f]{24}$/u, "Invalid Scripture revision for " + id);
    const bytes = await readAsset(`scripture/${id}/${revision}/manifest.json`);
    assert.equal(sha256(bytes), manifestSha256, "Changed Scripture manifest for " + id);
    const manifest = JSON.parse(bytes.toString("utf8"));
    const lookup = createScriptureLookup(manifest, readAsset);
    assert.equal(lookup.edition, id, "Unexpected Scripture edition");
    assert.equal(lookup.revision, revision, "Unexpected Scripture revision for " + id);

    const addresses = manifest.bookOrder.flatMap((book) =>
      manifest.books[book].chapters.map(({ number }) => book + "." + number));
    assert.equal(addresses.length, chapterCount, "Unexpected Scripture chapter count for " + id);
    const chapters = [];
    for (let start = 0; start < addresses.length; start += 64) {
      const marked = await Promise.all(addresses.slice(start, start + 64).map(async (address) => {
        const result = await lookup.getChapter(address);
        if (!result.ok) throw new Error(`Could not verify ${id} ${address}: ${result.status}`);
        return hasMarkedSpeech(result.value, address) ? address : undefined;
      }));
      chapters.push(...marked.filter(Boolean));
    }
    assert(chapters.length > 0, "No marked speech found in " + id);
    editions.push({ id, revision, manifestSha256, chapters });
  }
  return { format: 1, editions };
}

export async function verifyRedLetterChapterIndex(release, readAsset) {
  const saved = await readAsset(redLetterChapterIndexPath);
  const expected = await buildRedLetterChapterIndex(release, readAsset);
  assert(saved.toString("utf8") === serialize(expected),
    "Red-letter chapter index differs from the pinned Scripture chapters");
  return expected;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const mode = process.argv[2];
  assert(["--write", "--check"].includes(mode), "Choose --write or --check");
  const root = fileURLToPath(new URL("../staging-assets/", import.meta.url));
  const readAsset = (name) => readFile(join(root, name));
  const release = JSON.parse((await readAsset("scripture/index.json")).toString("utf8"));
  const index = mode === "--write"
    ? await buildRedLetterChapterIndex(release, readAsset)
    : await verifyRedLetterChapterIndex(release, readAsset);
  if (mode === "--write") await writeFile(join(root, redLetterChapterIndexPath), serialize(index));
  for (const { id, chapters } of index.editions) console.log(`${id.toUpperCase()} · ${chapters.length} chapters`);
}
