// Only resolve native, single-chapter citations in an edition the reader supports.
// Other references stay visible as text, never silently translated or shortened.
type Address = { edition: "KJV" | "BBE"; book: string; chapter: number };
export type Citation = Address & (
  | { first: number; last: number }
  | { first?: undefined; last?: undefined }
);
export type ReadingVerse = { label: string; text: string };

export function parseCitation(source: string, edition: string): Citation | null {
  if (edition !== "KJV" && edition !== "BBE") return null;
  const match = /^((?:[1-3] )?[A-Za-z]+(?: [A-Za-z]+)*) ([1-9]\d{0,2})(?::([1-9]\d{0,2})(?:[–-]([1-9]\d{0,2}))?)?$/u.exec(source);
  if (!match) return null;
  const [, title, chapter, start, end] = match;
  const address: Address = { edition, book: title === "Psalm" ? "Psalms" : title!, chapter: Number(chapter) };
  if (!start) return address;
  const first = Number(start);
  const last = Number(end ?? start);
  return last < first ? null : { ...address, first, last };
}

// The full reader expects the native book code from the loaded edition.
export function readerQuery({ edition, chapter, first, last }: Citation, bookCode: string) {
  let ref = bookCode + "." + chapter;
  if (first !== undefined) {
    ref += "." + first;
    if (last !== first) ref += "-" + last;
  }
  return new URLSearchParams({ edition: edition.toLowerCase(), ref });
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
