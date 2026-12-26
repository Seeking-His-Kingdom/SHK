export type KeyVerseSelection = {
  readonly reference: string;
  readonly context: string;
  readonly start: string;
  readonly end?: string;
};

const bookKey = (name: string) => name.trim().toLowerCase().replace(/^psalms?$/, "psalm");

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
  const bookIds = new Map(Array.from(names, ([id, name]) => [bookKey(name), id]));
  return references.map((reference): KeyVerseSelection => {
    const [, name, chapter, verse, endChapter, endVerse] =
      /^(.+?) ([1-9]\d*):([1-9]\d*[a-z]*)(?:[–-](?:([1-9]\d*):)?([1-9]\d*[a-z]*))?$/.exec(reference) ?? [];
    const book = name && bookIds.get(bookKey(name));
    if (!book || !chapter || !verse) throw new TypeError("Invalid Key Verse selection: " + reference);
    const context = name + " " + chapter + (endChapter && endChapter !== chapter ? "-" + endChapter : "");
    return {
      reference,
      context,
      start: book + "." + chapter + "." + verse,
      end: endVerse ? book + "." + (endChapter ?? chapter) + "." + endVerse : undefined,
    };
  });
}
