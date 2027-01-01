import { displayPassage, type PassageCatalog } from "./PassageBookOptions";
import { getPreviewEdition, previewEditions } from "./preview";
import type { PassageReference } from "./preview-references";
import { chapterAddress, parseReaderLocation, readerLocation } from "./reader-location";
import {
  comparisonAnchors, nativeReferences, readSplitColumn, splitPair, splitTestament,
  supportsSplitEdition, verifiedSplitEdition, type SplitPair,
} from "./split-verse-pairs";

export const splitViewMode = "split";
const editions = previewEditions.filter(verifiedSplitEdition);
export const comparisonEditions = (book: string) => editions.filter(item => supportsSplitEdition(item.id, book));
export const splitLabel = (id: string) => id === "grctr" ? "Greek TR" : id === "wlc" ? "Hebrew WLC" : id.toUpperCase();

const preferenceKey = (book: string) => "shk.bible-split.v1." + splitTestament(book);

export function preferredSplitPair(book: string, source: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey(book)) ?? "null");
    if (typeof saved?.left === "string" && typeof saved.right === "string") {
      return splitPair(book, source, saved.source === source ? saved.left : source, saved.right);
    }
  } catch { /* Reading also works without browser storage. */ }
  return splitPair(book, source);
}

export function saveSplitPair(book: string, source: string, pair: SplitPair) {
  try {
    localStorage.setItem(preferenceKey(book), JSON.stringify({ source, ...pair }));
  } catch { /* The current pair is still in the URL. */ }
}

async function comparisonLocation(source: PassageCatalog, request: PassageReference) {
  const id = source.lookup.edition;
  const address = chapterAddress(request);
  const ref = request.verse && address + "." + request.verse;
  const anchors = ref ? comparisonAnchors(id, ref) : [];
  if (anchors.length) return parseReaderLocation(anchors[0]!)!;
  // A whole native chapter can occupy a different chapter in the comparison,
  // e.g. Joel 4 in the Hebrew text. Prefer the chapter containing most of it.
  if (id === "wlc") {
    const native = await source.lookup.getChapter(address);
    if (!native.ok) return null;
    const counts = new Map<string, number>();
    for (const verse of native.value.verses) {
      for (const anchor of comparisonAnchors(id, address + "." + verse.label)) {
        const key = chapterAddress(parseReaderLocation(anchor)!);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    const best = [...counts].sort((a, b) => b[1] - a[1])[0];
    return best ? parseReaderLocation(best[0]) : null;
  }
  return { book: request.book, chapter: request.chapter };
}

export async function readSplitView(source: PassageCatalog, request: PassageReference, returnEdition: string, params: URLSearchParams) {
  const book = request.book;
  const choices = comparisonEditions(book);
  const sourceId = source.lookup.edition;
  if (![sourceId, "kjv"].every(id => choices.some(item => item.id === id))) return null;
  // Legacy split links have no column parameters and used the fixed KJV / TR pair.
  const pair = splitPair(book, sourceId, params.get("left") ?? "kjv", params.get("right"));
  const left = choices.find(item => item.id === pair.left);
  const right = choices.find(item => item.id === pair.right);
  if (!left || !right) return null;
  const [kjv, first, second, location] = await Promise.all([
    getPreviewEdition("kjv"), getPreviewEdition(left.id), getPreviewEdition(right.id), comparisonLocation(source, request),
  ]);
  if (!location) return null;
  const address = chapterAddress(location);
  const result = await kjv.lookup.getChapter(address);
  if (!result.ok) return null;
  const chapter = result.value;
  const [a, b] = await Promise.all([readSplitColumn(first, chapter), readSplitColumn(second, chapter)]);
  const rows = chapter.verses.map(({ label }, i) => ({ label, left: a.cells[i]!, right: b.cells[i]! }));
  const selected = location.verse && rows.some(row => row.label === location.verse);
  const passage = { book, chapter: location.chapter, verse: selected ? location.verse : undefined };
  const sourceLabel = splitLabel(sourceId) + " " + displayPassage(request, source);
  const message = request.verse && !selected
    ? sourceLabel + " has no separate comparison verse. Showing the chapter."
    : chapterAddress(request) !== address || request.verse !== passage.verse
      ? sourceLabel + " corresponds to " + displayPassage(passage, kjv) + " in KJV numbering."
      : undefined;

  // Navigation always uses the comparison numbering, including cross-chapter Hebrew rows.
  const bookOrder = kjv.bookOrder.filter(id => supportsSplitEdition(left.id, id) && supportsSplitEdition(right.id, id));
  const catalog = { ...kjv, bookOrder, books: Object.fromEntries(bookOrder.map(id => [id, kjv.books[id]!])) };
  const returning = choices.some(item => item.id === returnEdition) ? returnEdition : left.id;
  const native = nativeReferences(returning, readerLocation(passage))[0];
  const chapterStart = nativeReferences(returning, address + ".1")[0];
  const exit = returning === sourceId ? { edition: returning, passage: request }
    : passage.verse && native ? { edition: returning, passage: parseReaderLocation(native)! }
    : { edition: returning, passage: { book, chapter: chapterStart?.split(".")[1] ?? passage.chapter } };

  return { catalog, passage, rows, headings: a.headings.length ? a.headings : b.headings,
    left, right, pair, choices, message, exit, returnEdition: returning };
}

export type SplitReading = NonNullable<Awaited<ReturnType<typeof readSplitView>>>;
