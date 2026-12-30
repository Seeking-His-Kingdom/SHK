import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createScriptureLookup, type ScriptureDataReader } from "../app/shared/scripture/lookup.ts";
import { kjvSearchCorpusPath, type ScriptureSearchCorpus, type ScriptureSearchVerse } from "../app/shared/scripture/scripture-text-search.ts";

type EditionPin = {
  readonly id: string;
  readonly revision: string;
  readonly manifestSha256: string;
  readonly bookCount: number;
  readonly chapterCount: number;
};

type Manifest = {
  bookOrder: string[];
  books: Record<string, { chapters: { number: number }[] }>;
  metadata: unknown;
};

export function kjvSearchSource(release: { readonly editions: readonly EditionPin[] }) {
  const editions = release.editions.filter(({ id }) => id === "kjv");
  assert(editions.length === 1 && editions[0], "Expected exactly one KJV Scripture edition");
  const pin = editions[0];
  assert.match(pin.revision, /^v1-[0-9a-f]{24}$/u, "Invalid KJV revision");
  return { pin, path: kjvSearchCorpusPath(pin.revision) };
}

export async function buildKjvSearchCorpus(pin: EditionPin, readAsset: ScriptureDataReader): Promise<Buffer> {
  const { id, revision, manifestSha256, bookCount, chapterCount } = pin;
  assert.equal(id, "kjv");
  const manifestBytes = await readAsset(`scripture/${id}/${revision}/manifest.json`);
  assert.equal(createHash("sha256").update(manifestBytes).digest("hex"), manifestSha256, "Changed KJV manifest");
  const manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes)) as Manifest;
  const lookup = createScriptureLookup(manifest, readAsset);
  assert.equal(lookup.edition, id);
  assert.equal(lookup.revision, revision);
  assert.equal(manifest.bookOrder.length, bookCount);
  assert(manifest.metadata && typeof manifest.metadata === "object", "Missing KJV source and rights metadata");
  const addresses = manifest.bookOrder.flatMap(book => manifest.books[book]!.chapters.map(({ number }) => `${book}.${number}`));
  assert.equal(addresses.length, chapterCount);

  const verses: ScriptureSearchVerse[] = [];
  for (let start = 0; start < addresses.length; start += 64) {
    const chapters = await Promise.all(addresses.slice(start, start + 64).map(async address => {
      const result = await lookup.getChapter(address);
      if (!result.ok) throw new Error(`Could not verify KJV ${address}: ${result.status}`);
      return result.value.verses.filter(verse => verse.text.trim()).map(({ label, text }): ScriptureSearchVerse =>
        [`${address}.${label}`, text]);
    }));
    for (const chapter of chapters) verses.push(...chapter);
  }

  const corpus: ScriptureSearchCorpus = { format: 1, edition: id, revision, manifestSha256, metadata: manifest.metadata, verses };
  return Buffer.from(JSON.stringify(corpus) + "\n");
}
