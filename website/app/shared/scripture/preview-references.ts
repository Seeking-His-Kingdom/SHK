import { normalizeBookName, resolveBibleBook } from "./book-catalog.ts";

export type KeyVerseSelection = {
  readonly reference: string;
  readonly context: string;
  readonly start: string;
  readonly end?: string;
};

export type PassageReference = {
  readonly book: string;
  readonly chapter: string;
  readonly verse?: string;
  readonly endChapter?: string;
  readonly endVerse?: string;
};

const readableReference = /^(.+?)\s+([1-9]\d*)(?:\s*:\s*([1-9]\d*[a-z]*)(?:\s*[-–—]\s*(?:([1-9]\d*)\s*:\s*)?([1-9]\d*[a-z]*))?)?$/i;

export function parsePassageReference(input: string, names: ReadonlyMap<string, string>): PassageReference | null {
  const [, label, chapter, verse, endChapter, endVerse] = readableReference.exec(input.trim()) ?? [];
  if (!label || !chapter) return null;

  const key = normalizeBookName(label);
  const nativeId = key.toUpperCase();
  const sharedId = resolveBibleBook(label);
  const book = names.has(nativeId) ? nativeId : (
    [...names].find(([, name]) => normalizeBookName(name) === key)?.[0]
    ?? (sharedId && names.has(sharedId) ? sharedId : undefined)
  );
  if (!book) return null;
  return { book, chapter, verse: verse?.toLowerCase(), endChapter, endVerse: endVerse?.toLowerCase() };
}

export function bookNamesFromManifest(manifest: unknown): ReadonlyMap<string, string> {
  if (typeof manifest !== "object" || manifest === null || !("books" in manifest)
    || typeof manifest.books !== "object" || manifest.books === null) {
    throw new TypeError("Scripture manifest has no book names");
  }

  const names = new Map<string, string>();
  for (const [id, book] of Object.entries(manifest.books)) {
    if (typeof book !== "object" || book === null || !("name" in book) || typeof book.name !== "string") {
      throw new TypeError("Scripture book is missing its name");
    }
    names.set(id, book.name);
  }
  return names;
}

/** Resolve preview display labels to edition-native references without splitting a selection. */
export function keyVerseSelections(references: readonly string[], names: ReadonlyMap<string, string>) {
  return references.map((reference): KeyVerseSelection => {
    const selection = parsePassageReference(reference, names);
    if (!selection?.verse) throw new TypeError("Invalid Key Verse selection: " + reference);
    const { book, chapter, verse, endChapter, endVerse } = selection;
    const name = readableReference.exec(reference.trim())?.[1] ?? names.get(book) ?? book;
    const context = name + " " + chapter + (endChapter && endChapter !== chapter ? "-" + endChapter : "");
    return {
      reference,
      context,
      start: book + "." + chapter + "." + verse,
      end: endVerse ? book + "." + (endChapter ?? chapter) + "." + endVerse : undefined,
    };
  });
}
