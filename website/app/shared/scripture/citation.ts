import type { PassageCatalog } from "./PassageBookOptions";
import type { PassageReference } from "./preview-references";
import { chapterAddress, readerLocation, readReaderPassages } from "./reader-location.ts";
import { dailyEditions, type DailyEdition } from "./daily-edition.ts";

type Address = { edition: Uppercase<DailyEdition>; book: string; chapter: number };
export type Citation = Address & (
  | { first: number; last: number }
  | { first?: undefined; last?: undefined }
);
export type ReadingVerse = { label: string; text: string };

export function parseCitation(source: string, edition: string): Citation | null {
  if (edition !== edition.toUpperCase() || !Object.hasOwn(dailyEditions, edition.toLowerCase())) return null;
  const match = /^((?:[1-3] )?[A-Za-z]+(?: [A-Za-z]+)*) ([1-9]\d{0,2})(?::([1-9]\d{0,2})(?:[–-]([1-9]\d{0,2}))?)?$/u.exec(source);
  if (!match) return null;
  const [, title, chapter, start, end] = match;
  const address: Address = { edition: edition as Address["edition"], book: title === "Psalm" ? "Psalms" : title!, chapter: Number(chapter) };
  if (!start) return address;
  const first = Number(start);
  const last = Number(end ?? start);
  return last < first ? null : { ...address, first, last };
}

export type Selection = Citation & { endChapter?: number };

// Commas carry the book and, for bare verse numbers, the chapter.
// A semicolon starts an independent, fully named reference.
export function parseCitations(source: string, edition: string): Selection[] | null {
  const selections: Selection[] = [];
  for (const group of source.split(/;\s*/u)) {
    let prior: Selection | undefined;
    for (const part of group.split(/,\s*/u)) {
      let full = part;
      if (prior) {
        if (prior.first === undefined) return null;
        const chapter = /^\d+:/u.test(part) ? "" : (prior.endChapter ?? prior.chapter) + ":";
        full = prior.book + " " + chapter + part;
      }
      const span = /^(.+:\d+)[–-]([1-9]\d{0,2}):([1-9]\d{0,2})$/u.exec(full);
      const citation = parseCitation(span?.[1] ?? full, edition);
      if (!citation) return null;
      if (span) {
        if (citation.first === undefined || Number(span[2]) <= citation.chapter) return null;
        prior = { ...citation, endChapter: Number(span[2]), last: Number(span[3]) };
      } else {
        prior = citation;
      }
      selections.push(prior);
    }
  }
  return selections;
}

function nativeReference({ chapter, first, endChapter, last }: Selection, book: string): PassageReference {
  return {
    book, chapter: String(chapter),
    verse: first === undefined ? undefined : String(first),
    endChapter: endChapter === undefined ? undefined : String(endChapter),
    endVerse: endChapter !== undefined || last !== first ? String(last) : undefined,
  };
}

export function prepareReading(citation: Citation, verses: readonly ReadingVerse[]) {
  const { first, last } = citation;
  const chapter = verses.map(({ label, text }) => ({
    label, text, cited: first !== undefined && Number(label) >= first && Number(label) <= last,
  }));
  if (first === undefined) {
    if (!chapter.some(verse => verse.text.trim())) throw new Error("Empty Scripture chapter");
    return { chapter, passage: chapter };
  }
  const passage = chapter.filter(verse => verse.cited);
  if (passage.length !== last - first + 1 ||
      passage.some((verse, i) => verse.label !== String(first + i) || !verse.text.trim())) {
    throw new Error("Incomplete Scripture passage");
  }
  return { chapter, passage };
}

type PassageBlock = { heading: string; chapter: string; verses: ReadingVerse[] };
type ChapterView = { title: string; verses: ReturnType<typeof prepareReading>["chapter"] };

export async function loadReading(catalog: PassageCatalog, selections: readonly Selection[]) {
  const edition = selections[0]?.edition;
  if (!edition || catalog.lookup.edition !== edition.toLowerCase() || selections.some(item => item.edition !== edition)) {
    throw new Error("Invalid edition");
  }
  const references = selections.map(item => {
    const code = Array.from(catalog.bookNames).find(([, name]) => name === item.book)?.[0];
    if (!code) throw new Error("Unknown book");
    return nativeReference(item, code);
  });

  const readings = await readReaderPassages(catalog, references);
  if (readings.length !== selections.length) throw new Error("Missing selection");
  const groups: PassageBlock[] = [];
  const chapters = new Map<string, ChapterView>();
  const query = new URLSearchParams({ edition: edition.toLowerCase() });
  for (const [index, { passage, result }] of readings.entries()) {
    if (!result.ok || !result.value.length) throw new Error("Passage unavailable");
    const selection = selections[index]!;
    // Keep separate ranges separate. Split a continuous span at chapter boundaries
    // so the full reader also opens every chapter of a multi-chapter selection.
    const end = selection.endChapter ?? selection.chapter;
    for (let chapter = selection.chapter; chapter <= end; chapter++) {
      const verses = result.value.filter(row => row.chapter === chapter).map(row => row.verse);
      const title = selection.book + " " + chapter;
      const key = chapterAddress({ book: passage.book, chapter: String(chapter) });
      let view = chapters.get(key);
      if (!view) {
        const context = await catalog.lookup.getChapter(key);
        if (!context.ok) throw new Error("Chapter unavailable");
        view = { title, verses: context.value.verses.map(({ label, text }) => ({ label, text, cited: false })) };
        chapters.set(key, view);
      }
      const part: Citation = selection.first === undefined ? selection : {
        edition, book: selection.book, chapter,
        first: chapter === selection.chapter ? selection.first : 1,
        last: chapter === end ? selection.last : Number(view.verses.at(-1)?.label),
      };
      const expected = prepareReading(part, view.verses).passage;
      if (verses.length !== expected.length || verses.some((row, i) =>
        row.label !== expected[i]?.label || row.text !== expected[i]?.text)) throw new Error("Incomplete passage");

      if (part.first !== undefined) {
        const labels = new Set(verses.map(row => row.label));
        for (const row of view.verses) if (labels.has(row.label)) row.cited = true;
      }
      const heading = part.first === undefined ? title : title + ":" + part.first + (part.last === part.first ? "" : "–" + part.last);
      groups.push({ heading, chapter: key, verses });
      query.append("ref", readerLocation(nativeReference(part, passage.book)));
    }
  }
  return { groups, chapters, query };
}
