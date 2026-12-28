import type { LocatedVerse, ScriptureResult } from "./lookup";
import type { PassageCatalog } from "./PassageBookOptions";
import type { PassageReference } from "./preview-references";

export type GospelRange = PassageReference & { verse: string; endVerse: string };

export type GospelReading = {
  verses: LocatedVerse[];
  omitted: string[];
};

export async function readGospelRange(
  catalog: Pick<PassageCatalog, "books" | "lookup">,
  range: GospelRange,
): Promise<ScriptureResult<GospelReading>> {
  const firstChapter = Number(range.chapter);
  const lastChapter = Number(range.endChapter ?? range.chapter);
  const firstVerse = Number(range.verse);
  const lastVerse = Number(range.endVerse);
  if (![firstChapter, lastChapter, firstVerse, lastVerse].every(value => Number.isSafeInteger(value) && value > 0)
    || firstChapter > lastChapter || (firstChapter === lastChapter && firstVerse > lastVerse)) {
    return { ok: false, status: "invalid-reference" };
  }

  const chapters = catalog.books[range.book]?.chapters.filter(({ number }) => number >= firstChapter && number <= lastChapter);
  if (chapters?.length !== lastChapter - firstChapter + 1) return { ok: false, status: "outside-coverage" };
  const loaded = await Promise.all(chapters.map(({ number }) => catalog.lookup.getChapter(`${range.book}.${number}`)));
  const reading: GospelReading = { verses: [], omitted: [] };

  // The harmony gives inclusive numeric addresses. Read whole native verse records
  // within those bounds even when an endpoint has no text in the selected edition.
  for (const result of loaded) {
    if (!result.ok) return result;
    const { edition, revision, book, chapter, verses } = result.value;
    const start = chapter === firstChapter ? firstVerse : 1;
    const end = chapter === lastChapter ? lastVerse
      : Math.max(0, ...verses.flatMap(verse => verse.covers.map(label => Number.parseInt(label, 10))));
    const available = new Set<number>();
    for (const verse of verses) {
      const addresses = verse.covers.map(label => Number.parseInt(label, 10))
        .filter(address => address >= start && address <= end);
      if (addresses.length === 0) continue;
      if (!verse.text.trim() && !verse.notes?.length) continue;
      reading.verses.push({ edition, revision, book, chapter, verse });
      for (const address of addresses) available.add(address);
    }
    for (let verse = start; verse <= end; verse++) {
      if (!available.has(verse)) reading.omitted.push(`${chapter}:${verse}`);
    }
  }

  return { ok: true, value: reading };
}
