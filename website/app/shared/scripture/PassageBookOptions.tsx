import type { getPreviewEdition } from "./preview";
import type { PassageReference } from "./preview-references";

export type PassageCatalog = Awaited<ReturnType<typeof getPreviewEdition>>;

const extraNames: ReadonlyMap<string, string> = new Map([
  ["TOB", "Tobit"], ["JDT", "Judith"], ["WIS", "Wisdom"], ["SIR", "Sirach"],
  ["BAR", "Baruch"], ["LJE", "Letter of Jeremiah"], ["S3Y", "Prayer of Azarias"],
  ["SUS", "Susanna"], ["BEL", "Bel and the Dragon"], ["1MA", "1 Maccabees"],
  ["2MA", "2 Maccabees"], ["1ES", "1 Esdras"], ["MAN", "Prayer of Manasseh"],
  ["3MA", "3 Maccabees"], ["4MA", "4 Maccabees"],
]);

export function bookName(id: string, catalog: Pick<PassageCatalog, "bookNames">) {
  if (id === "ESG") return "Esther (Greek)";
  if (id === "DAG") return "Daniel (Greek)";
  return extraNames.get(id) ?? catalog.bookNames.get(id) ?? id;
}

export function displayPassage(passage: PassageReference, catalog: Pick<PassageCatalog, "bookNames">) {
  const { book, chapter, verse, endChapter, endVerse } = passage;
  const name = bookName(book, catalog);
  const start = verse ? `:${verse}` : "";
  const end = endVerse ? `–${endChapter && endChapter !== chapter ? endChapter + ":" : ""}${endVerse}` : "";
  return `${name} ${chapter}${start}${end}`;
}

export function chapterPickerCatalog(catalog: PassageCatalog, chapters: readonly PassageReference[]): PassageCatalog {
  const selected = new Set(chapters.map(({ book, chapter }) => `${book}.${chapter}`));
  const books = Object.fromEntries(catalog.bookOrder.flatMap(book => {
    const marked = catalog.books[book]?.chapters.filter(({ number }) => selected.has(`${book}.${number}`)) ?? [];
    return marked.length ? [[book, { chapters: marked }]] : [];
  }));
  return { ...catalog, books, bookOrder: catalog.bookOrder.filter(book => Object.hasOwn(books, book)) };
}

export function BookOptions({ catalog }: { catalog: PassageCatalog }) {
  const option = (id: string) => <option key={id} value={id}>{bookName(id, catalog)}</option>;
  const { bookOrder, lookup } = catalog;
  if (lookup.edition !== "grclxx" && lookup.edition !== "lxx2012") return bookOrder.map(option);

  const additional = bookOrder.filter(id => extraNames.has(id));
  const main = bookOrder.filter(id => !extraNames.has(id));
  const ordered = lookup.edition === "grclxx"
    ? main.filter(id => id !== "ESG" && id !== "DAG").flatMap(id => {
      if (id === "EZR") return [id, "ESG"];
      if (id === "EZK") return [id, "DAG"];
      return [id];
    })
    : main;
  return (
    <>
      <optgroup label="Main books">{ordered.map(option)}</optgroup>
      <optgroup label="Additional books">{additional.map(option)}</optgroup>
    </>
  );
}
