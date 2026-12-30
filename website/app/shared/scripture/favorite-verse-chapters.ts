import type { PassageCatalog } from "./PassageBookOptions";
import { chapterAddress, requestLocation } from "./reader-location";
import type { KeyVerseSelection, PassageReference } from "./preview-references";

export type FavoriteChapter = {
  passage: PassageReference;
  selections: readonly PassageReference[];
};

export const favoriteVersesMode = "favorite-verses";
export const favoriteVersesEdition = "kjv";

/** Index the approved selections in Bible order without splitting a chapter-spanning range. */
export function favoriteVerseChapters(catalog: Pick<PassageCatalog, "books" | "bookOrder">,
  selections: readonly KeyVerseSelection[]): FavoriteChapter[] {
  const byChapter = new Map<string, PassageReference[]>();
  for (const { start, end } of selections) {
    const passage = requestLocation(end ? { kind: "range", start, end } : { kind: "verse", reference: start });
    if (!passage?.verse) throw new Error("Invalid Favorite Verses reference");
    const first = Number(passage.chapter);
    const last = Number(passage.endChapter ?? passage.chapter);
    const chapters = catalog.books[passage.book]?.chapters.filter(({ number }) => number >= first && number <= last);
    if (!chapters?.length || chapters[0]?.number !== first || chapters.at(-1)?.number !== last) {
      throw new Error("Favorite Verses reference outside the source edition");
    }
    for (const { number } of chapters) {
      const address = `${passage.book}.${number}`;
      const chapterSelections = byChapter.get(address);
      if (chapterSelections) chapterSelections.push(passage);
      else byChapter.set(address, [passage]);
    }
  }

  const selectionOrder = new Intl.Collator("en", { numeric: true });
  return catalog.bookOrder.flatMap(book => (catalog.books[book]?.chapters ?? []).flatMap(({ number }) => {
    const passage = { book, chapter: String(number) };
    const selections = byChapter.get(chapterAddress(passage));
    if (!selections) return [];
    selections.sort((a, b) => Number(a.chapter) - Number(b.chapter) || selectionOrder.compare(a.verse ?? "", b.verse ?? ""));
    return [{ passage, selections }];
  }));
}

export function favoriteChapterIndex(chapters: readonly FavoriteChapter[], bookOrder: readonly string[], requested: PassageReference | null) {
  if (!requested) return 0;
  const book = bookOrder.indexOf(requested.book);
  if (book < 0) return 0;
  const chapter = Number(requested.chapter);
  const next = chapters.findIndex(({ passage }) => bookOrder.indexOf(passage.book) > book
    || (passage.book === requested.book && Number(passage.chapter) >= chapter));
  return next < 0 ? Math.max(0, chapters.length - 1) : next;
}
