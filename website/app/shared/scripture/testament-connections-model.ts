import index from "../../data/testament-connections.v1.json";
import numbering from "../../../staging-assets/scripture/interlinear/v1/reference-map.json";
import type { PassageReference } from "./preview-references";
import { chapterAddress, parseReaderLocation, readerLocation } from "./reader-location";

export const connectionBooks = index.books;
export const connectionEdition = index.edition;
export const connectionRevision = index.revision;

// The reviewed English profile uses the KJV numbering convention, with
// explicit WEB relocations and a known BSB boundary exception.
const englishRevisions = new Map([
  ["kjv", numbering.kjvRevision],
  ["asv", "v1-95266677eb5e4bab6d289b43"],
  ["bsb", numbering.editionRules.bsb.revision],
  ["bbe", "v1-371183b79f643a8c1fe54963"],
]);
const webByEnglishAddress = new Map(Object.entries(numbering.editionRules.web.moves)
  .map(([webAddress, englishAddress]) => [englishAddress, webAddress]));
const webRelocations = new Set(Object.keys(numbering.editionRules.web.moves));
const bsbBoundaries = new Set(Object.keys(numbering.editionRules.bsb.differences));

export function supportsConnectionGutter(edition: string, revision: string) {
  return edition === connectionEdition ? revision === connectionRevision
    : englishRevisions.get(edition) === revision && numbering.editionRules.web.revision === connectionRevision;
}

export function comparisonEdition(value: string | null) {
  return value && englishRevisions.has(value) ? value.toUpperCase() : null;
}

const places = new Map<string, number>();
const names = new Map<string, string>();
let chapterCount = 0;
let oldChapterCount = 0;
for (const book of connectionBooks) {
  names.set(book.id, book.name);
  for (const chapter of book.chapters) places.set(`${book.id}.${chapter}`, chapterCount++);
  if (book.testament === "old") oldChapterCount += book.chapters.length;
}
export const connectionBookNames: ReadonlyMap<string, string> = names;
export const connectionChapterCount = chapterCount;
export const connectionOldChapters = oldChapterCount;

export function parseConnectionReference(value: string | null | undefined) {
  const passage = value ? parseReaderLocation(value) : null;
  if (!passage || !places.has(chapterAddress(passage))) return null;
  if (passage.endChapter && !places.has(`${passage.book}.${passage.endChapter}`)) return null;
  return passage;
}

export function chapterPosition(passage: PassageReference) {
  return places.get(chapterAddress(passage))!;
}

type End = { start: number; end: number; first?: string; last?: string };

function extent(passage: PassageReference): End {
  const start = chapterPosition(passage);
  return { start, end: passage.endChapter ? places.get(`${passage.book}.${passage.endChapter}`)! : start,
    first: passage.verse, last: passage.endVerse ?? passage.verse };
}

const verseOrder = new Intl.Collator("en", { numeric: true });
function overlaps(one: End, two: End) {
  if (one.end < two.start || two.end < one.start) return false;
  if (one.end === two.start && one.last && two.first && verseOrder.compare(one.last, two.first) < 0) return false;
  return !(two.end === one.start && two.last && one.first && verseOrder.compare(two.last, one.first) < 0);
}

export type TestamentConnection = {
  id: string;
  source: PassageReference;
  target: PassageReference;
  sourceExtent: End;
  targetExtent: End;
};

export const testamentConnections: TestamentConnection[] = index.edges.map(([origin, destination], id) => {
  const source = parseConnectionReference(origin)!;
  const target = parseConnectionReference(destination)!;
  return { id: String(id), source, target, sourceExtent: extent(source), targetExtent: extent(target) };
});

const byChapter = new Map<number, TestamentConnection[]>();
for (const edge of testamentConnections) {
  const covered = new Set<number>();
  for (const { start, end } of [edge.sourceExtent, edge.targetExtent]) {
    for (let chapter = start; chapter <= end; chapter++) covered.add(chapter);
  }
  for (const chapter of covered) {
    const edges = byChapter.get(chapter) ?? [];
    edges.push(edge);
    byChapter.set(chapter, edges);
  }
}

function endpointMatches(endpoint: End, anchor: End) {
  return (!anchor.first || !!endpoint.first) && overlaps(endpoint, anchor);
}

export function connectionEnds(edge: TestamentConnection, focus: PassageReference | null) {
  return focus && endpointMatches(edge.targetExtent, extent(focus)) && !endpointMatches(edge.sourceExtent, extent(focus))
    ? [edge.target, edge.source] as const : [edge.source, edge.target] as const;
}

export function connectionsAt(passage: PassageReference | null) {
  if (!passage) return testamentConnections;
  const anchor = extent(passage);
  const candidates = new Set<TestamentConnection>();
  for (let chapter = anchor.start; chapter <= anchor.end; chapter++) {
    for (const edge of byChapter.get(chapter) ?? []) candidates.add(edge);
  }
  return [...candidates].filter(edge => endpointMatches(edge.sourceExtent, anchor) || endpointMatches(edge.targetExtent, anchor))
    .sort((a, b) => {
      const [aStart, aEnd] = connectionEnds(a, passage);
      const [bStart, bEnd] = connectionEnds(b, passage);
      return chapterPosition(aStart) - chapterPosition(bStart)
        || verseOrder.compare(aStart.verse ?? "", bStart.verse ?? "")
        || chapterPosition(aEnd) - chapterPosition(bEnd)
        || verseOrder.compare(aEnd.verse ?? "", bEnd.verse ?? "");
    });
}

export function hasTestamentConnection(reference: string, covered: readonly string[]) {
  const passage = parseConnectionReference(reference);
  if (!passage) return false;
  const chapter = chapterPosition(passage);
  const candidates = byChapter.get(chapter);
  if (!candidates?.length) return false;
  return covered.some(verse => {
    const anchor = { start: chapter, end: chapter, first: verse, last: verse };
    return candidates.some(edge => endpointMatches(edge.sourceExtent, anchor) || endpointMatches(edge.targetExtent, anchor));
  });
}

export function connectionForVerse(reference: string, covered: readonly string[], edition: string) {
  const passage = parseConnectionReference(reference);
  if (!passage) return null;
  if (edition === connectionEdition) {
    return hasTestamentConnection(reference, covered) ? { passage, sameNumber: false } : null;
  }
  for (const verse of covered) {
    const source = readerLocation({ book: passage.book, chapter: passage.chapter, verse });
    if (edition === "bsb" && bsbBoundaries.has(source)) continue;
    const translated = webByEnglishAddress.get(source);
    if (!translated && webRelocations.has(source)) continue;
    const target = translated ?? source;
    const anchor = parseConnectionReference(target);
    if (anchor?.verse && hasTestamentConnection(target, [anchor.verse])) {
      return { passage: anchor, sameNumber: !translated };
    }
  }
  return null;
}

export function connectionLabel(passage: PassageReference) {
  const name = names.get(passage.book);
  const end = passage.endVerse ? `–${passage.endChapter ? passage.endChapter + ":" : ""}${passage.endVerse}` : "";
  return `${name} ${passage.chapter}${passage.verse ? ":" + passage.verse : ""}${end}`;
}

export function connectionSearch(passage: PassageReference, numberingEdition?: string) {
  const query = new URLSearchParams({ ref: readerLocation(passage) });
  if (numberingEdition) query.set("numbering", numberingEdition);
  return "?" + query;
}
