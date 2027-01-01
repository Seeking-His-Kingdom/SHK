import type { PassageVerse } from "./PassageVerses";
import type { PassageCatalog } from "./PassageBookOptions";
import type { LocatedVerse, PassageRequest, ScriptureChapter, ScriptureResult } from "./lookup";
import type { PassageReference } from "./preview-references";

export type ReaderChapter = {
  chapter: ScriptureChapter;
  selectedLabels?: ReadonlySet<string>;
};

export type ReaderPassage = {
  passage: PassageReference;
  result: ScriptureResult<readonly LocatedVerse[]>;
};

const linkReference = /^([0-9A-Z]{3})\.([1-9]\d*)(?:\.([1-9]\d*[a-z]*)(?:-(?:([1-9]\d*)\.)?([1-9]\d*[a-z]*))?)?$/u;

export function parseReaderLocation(reference: string): PassageReference | null {
  const match = linkReference.exec(reference);
  if (!match) return null;
  const [, book, chapter, verse, endChapter, endVerse] = match;
  if (!book || !chapter) return null;
  return { book, chapter, verse, endChapter, endVerse };
}

export function chapterAddress({ book, chapter }: PassageReference) {
  return `${book}.${chapter}`;
}

const resumeStorageKey = "shk.bible-reader-resume.v1";

export type ReaderResume = { edition: string; passage: PassageReference };

export function readReaderResume(): ReaderResume | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(resumeStorageKey);
    if (!raw) return null;
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== "object" || !("edition" in saved) || !("chapter" in saved)
      || typeof saved.edition !== "string" || typeof saved.chapter !== "string") return null;
    const passage = parseReaderLocation(saved.chapter);
    return passage && !passage.verse ? { edition: saved.edition, passage } : null;
  } catch {
    return null;
  }
}

export function saveReaderResume(edition: string, passage: PassageReference) {
  if (typeof window === "undefined") return;
  try {
    const saved = JSON.stringify({ edition, chapter: chapterAddress(passage) });
    if (window.localStorage.getItem(resumeStorageKey) !== saved) window.localStorage.setItem(resumeStorageKey, saved);
  } catch {
    // A blocked or full browser store cannot prevent ordinary reading.
  }
}

export function readerLocation(passage: PassageReference) {
  const { verse, endChapter, endVerse } = passage;
  const chapter = chapterAddress(passage);
  if (!verse) return chapter;
  if (!endVerse) return `${chapter}.${verse}`;
  return `${chapter}.${verse}-${endChapter ? endChapter + "." : ""}${endVerse}`;
}

export function selectedChapterPassages(chapter: ScriptureChapter, addresses: ReadonlySet<string>) {
  const location = { book: chapter.book, chapter: String(chapter.chapter) };
  const address = chapterAddress(location);
  const ranges: { verse: string; endVerse?: string }[] = [];
  let range: (typeof ranges)[number] | undefined;
  for (const verse of chapter.verses) {
    if (!addresses.has(`${address}.${verse.label}`)) {
      range = undefined;
      continue;
    }
    const first = verse.covers[0] ?? verse.label;
    const last = verse.covers.at(-1) ?? verse.label;
    if (range) {
      range.endVerse = last;
    } else {
      range = { verse: first, endVerse: last === first ? undefined : last };
      ranges.push(range);
    }
  }
  return ranges.map(verseRange => ({ ...location, ...verseRange }));
}

export function verseAddress({ book, chapter, verse }: PassageVerse) {
  return book + "." + chapter + "." + verse.label;
}

export function selectedRows(rows: readonly PassageVerse[], addresses?: ReadonlySet<string>) {
  const selected = new Map<string, PassageVerse>();
  if (addresses?.size) {
    for (const row of rows) {
      const key = verseAddress(row);
      if (addresses.has(key)) selected.set(key, row);
    }
  }
  return [...selected.values()];
}

// Exact, single-number verses from a citation or a word search have no markup layer.
export function excerptVerse(address: string, text: string): PassageVerse {
  const location = parseReaderLocation(address);
  if (!location?.verse || location.endVerse) throw new Error("Invalid verse address");
  const { book, chapter, verse: label } = location;
  return { book, chapter: Number(chapter), verse: { label, covers: [label], text } };
}

/** Compress selected excerpts without pulling in the verses omitted from the display. */
export function selectedExcerptPassages(verses: readonly Pick<LocatedVerse, "book" | "chapter" | "verse">[],
  addresses?: ReadonlySet<string>): PassageReference[] {
  const ranges: PassageReference[] = [];
  const counted = new Set<string>();
  for (const { book, chapter, verse } of verses) {
    const address = `${book}.${chapter}.${verse.label}`;
    if ((addresses && !addresses.has(address)) || counted.has(address)) continue;
    counted.add(address);
    const first = verse.covers[0] ?? verse.label;
    const last = verse.covers.at(-1) ?? first;
    const previous = ranges.at(-1);
    const previousLast = previous?.endVerse ?? previous?.verse ?? "";
    if (previous?.book === book && previous.chapter === String(chapter)
      && /^\d+$/u.test(first) && /^\d+$/u.test(previousLast) && Number(first) === Number(previousLast) + 1) {
      ranges[ranges.length - 1] = { ...previous, endVerse: last };
    } else {
      ranges.push({ book, chapter: String(chapter), verse: first, endVerse: last === first ? undefined : last });
    }
  }
  return ranges;
}

export function passageRequest(passage: PassageReference): PassageRequest {
  const { book, chapter, verse, endChapter, endVerse } = passage;
  const reference = chapterAddress(passage);
  if (!verse) return { kind: "chapter", reference };
  const start = `${reference}.${verse}`;
  return endVerse ? { kind: "range", start, end: `${book}.${endChapter ?? chapter}.${endVerse}` }
    : { kind: "verse", reference: start };
}

export function requestLocation(request: PassageRequest): PassageReference | null {
  if (request.kind !== "range") return parseReaderLocation(request.reference);
  const first = parseReaderLocation(request.start);
  const last = parseReaderLocation(request.end);
  if (!first?.verse || !last?.verse || first.book !== last.book) return null;
  return { ...first, endChapter: first.chapter === last.chapter ? undefined : last.chapter, endVerse: last.verse };
}

function bookEdge(catalog: PassageCatalog, book: string, fromEnd = false): PassageReference | null {
  const number = catalog.books[book]?.chapters.at(fromEnd ? -1 : 0)?.number;
  return number === undefined ? null : { book, chapter: String(number) };
}

export function defaultReaderPassage(catalog: PassageCatalog) {
  const firstBook = catalog.bookOrder[0];
  return bookEdge(catalog, "JHN") ?? (firstBook ? bookEdge(catalog, firstBook) : null);
}

export function adjacentChapter(catalog: PassageCatalog, passage: PassageReference, direction: -1 | 1) {
  const chapters = catalog.books[passage.book]?.chapters;
  const index = chapters?.findIndex(chapter => String(chapter.number) === passage.chapter) ?? -1;
  if (index < 0) return null;
  const neighbor = chapters?.[index + direction];
  if (neighbor) return { book: passage.book, chapter: String(neighbor.number) };
  const bookIndex = catalog.bookOrder.indexOf(passage.book);
  const nextBook = catalog.bookOrder[bookIndex + direction];
  return nextBook ? bookEdge(catalog, nextBook, direction === -1) : null;
}

function verseIndex(chapter: ScriptureChapter, label: string) {
  return chapter.verses.findIndex(verse => verse.label === label || verse.covers.includes(label));
}

function chapterVerses(chapter: ScriptureChapter): LocatedVerse[] {
  const { book, chapter: number, edition, revision } = chapter;
  return chapter.verses.map(verse => ({ book, chapter: number, edition, revision, verse }));
}

export async function readReaderPassages(catalog: PassageCatalog, selections: readonly PassageReference[]): Promise<ReaderPassage[]> {
  const readings = await catalog.lookup.getPassages(selections.map(passageRequest));
  return Promise.all(readings.map(async (result, index): Promise<ReaderPassage> => {
    const passage = selections[index]!;
    if (result.ok) {
      const reading = result.value;
      const verses = "length" in reading ? reading : "verse" in reading ? [reading] : chapterVerses(reading);
      return { passage, result: { ok: true, value: verses } };
    }
    if (result.status === "unavailable-text" && result.reason === "note-only"
      && (!passage.endChapter || passage.chapter === passage.endChapter)) {
      const context = await readReaderChapter(catalog, passage);
      if (context.ok) {
        const verses = chapterVerses(context.value.chapter).filter(({ verse }) =>
          context.value.selectedLabels?.has(`${chapterAddress(passage)}.${verse.label}`));
        return { passage, result: { ok: true, value: verses } };
      }
    }
    return { passage, result };
  }));
}

/** Read the chapter around a native selection, including source-note-only verse records. */
export async function readReaderChapter(catalog: PassageCatalog, selection: PassageReference): Promise<ScriptureResult<ReaderChapter>> {
  const result = await catalog.lookup.getChapter(chapterAddress(selection));
  if (!result.ok) return result;
  const chapter = result.value;
  if (!selection.verse) return { ok: true, value: { chapter } };

  const start = verseIndex(chapter, selection.verse);
  if (start < 0) return { ok: false, status: "unavailable-text", reason: "missing-verse" };
  let end = start;
  if (selection.endVerse && selection.endChapter && selection.endChapter !== selection.chapter) {
    const lastNumber = Number(selection.endChapter);
    if (lastNumber < chapter.chapter) return { ok: false, status: "invalid-reference" };
    const inRange = catalog.books[chapter.book]?.chapters.filter(({ number }) => number >= chapter.chapter && number <= lastNumber);
    if (inRange?.length !== lastNumber - chapter.chapter + 1) return { ok: false, status: "outside-coverage" };
    const last = await catalog.lookup.getChapter(`${chapter.book}.${selection.endChapter}`);
    if (!last.ok) return last;
    if (verseIndex(last.value, selection.endVerse) < 0) return { ok: false, status: "unavailable-text", reason: "missing-verse" };
    end = chapter.verses.length - 1;
  } else if (selection.endVerse) {
    end = verseIndex(chapter, selection.endVerse);
    if (end < 0) return { ok: false, status: "unavailable-text", reason: "missing-verse" };
    const covers = chapter.verses[start]?.covers ?? [];
    const firstAddress = covers.indexOf(selection.verse);
    const lastAddress = covers.indexOf(selection.endVerse);
    if (end < start || (end === start && lastAddress >= 0 && firstAddress > lastAddress)) {
      return { ok: false, status: "invalid-reference" };
    }
  }

  const address = chapterAddress(selection);
  const selectedLabels = new Set(chapter.verses.slice(start, end + 1).map(verse => `${address}.${verse.label}`));
  return { ok: true, value: { chapter, selectedLabels } };
}

export function readerError(status: Exclude<ScriptureResult<unknown>, { ok: true }>["status"]) {
  switch (status) {
    case "outside-coverage": return "This passage is outside the selected edition’s coverage.";
    case "invalid-reference": return "Enter a chapter, verse or range in reading order.";
    case "unavailable-text": return "This verse isn’t available in the selected edition.";
    default: return "This passage could not be loaded. Try again.";
  }
}
