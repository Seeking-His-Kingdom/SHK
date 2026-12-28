import type { ScriptureVerse } from "./lookup";
import type { PassageCatalog } from "./PassageBookOptions";
import type { PassageReference } from "./preview-references";

export const wordsOfJesusMode = "words-of-jesus";

export function supportsWordsOfJesus(edition: string) {
  return edition === "kjv" || edition === "web";
}

type EditionPin = { id: string; revision: string; manifestSha256: string };
type ChapterCatalog = Pick<PassageCatalog, "bookOrder" | "books">;

export function verifiedSpeechChapters(data: unknown, edition: EditionPin, catalog: ChapterCatalog): PassageReference[] {
  if (!data || typeof data !== "object" || !("format" in data) || data.format !== 1
    || !("editions" in data) || !Array.isArray(data.editions)) throw new Error("Invalid speech chapter index");
  const matches = data.editions.filter(entry => entry?.id === edition.id);
  const entry = matches[0];
  if (matches.length !== 1 || entry.revision !== edition.revision || entry.manifestSha256 !== edition.manifestSha256
    || !Array.isArray(entry.chapters) || !entry.chapters.length) throw new Error("Stale speech chapter index");
  const wanted = new Set(entry.chapters);
  const chapters = catalog.bookOrder.flatMap(book => (catalog.books[book]?.chapters ?? [])
    .filter(({ number }) => wanted.has(`${book}.${number}`))
    .map(({ number }) => ({ book, chapter: String(number) })));
  if (chapters.length !== entry.chapters.length
    || chapters.some(({ book, chapter }, i) => `${book}.${chapter}` !== entry.chapters[i])) {
    throw new Error("Invalid speech chapter order");
  }
  return chapters;
}

export function adjacentSpeechChapter(chapters: readonly PassageReference[], bookOrder: readonly string[],
  passage: PassageReference, direction: -1 | 1) {
  const bookPosition = bookOrder.indexOf(passage.book);
  if (bookPosition < 0) return null;
  const match = (chapter: PassageReference) => {
    const difference = bookOrder.indexOf(chapter.book) - bookPosition || Number(chapter.chapter) - Number(passage.chapter);
    return difference * direction > 0;
  };
  return (direction === 1 ? chapters : [...chapters].reverse()).find(match) ?? null;
}

export function speechChapterCatalog(catalog: PassageCatalog, chapters: readonly PassageReference[]): PassageCatalog {
  const selected = new Set(chapters.map(({ book, chapter }) => `${book}.${chapter}`));
  const books = Object.fromEntries(catalog.bookOrder.flatMap(book => {
    const marked = catalog.books[book]?.chapters.filter(({ number }) => selected.has(`${book}.${number}`)) ?? [];
    return marked.length ? [[book, { chapters: marked }]] : [];
  }));
  return { ...catalog, books, bookOrder: catalog.bookOrder.filter(book => Object.hasOwn(books, book)) };
}

export function speechExcerpts(verse: ScriptureVerse): string[] {
  return (verse.styles ?? []).filter(({ marker, start, end }) =>
    marker === "wj" && start < end && start >= 0 && end <= verse.text.length)
    .sort((a, b) => a.start - b.start)
    .map(({ start, end }) => verse.text.slice(start, end));
}
