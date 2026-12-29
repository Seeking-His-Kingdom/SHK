import greekManifest from "../../../staging-assets/scripture/grctr/v1-e31393471cf90642f90c8a80/manifest.json";
import { bookName, type PassageCatalog } from "./PassageBookOptions";
import { getPreviewEdition } from "./preview";
import type { PassageReference } from "./preview-references";
import { chapterAddress, parseReaderLocation, readerLocation } from "./reader-location";
import { resolveFromKjv, resolveKjvAnchor } from "./reader-reference-map";
import { pairSplitVerses } from "./split-verse-pairs";

export const splitViewMode = "split";
const splitBooks = new Set(greekManifest.bookOrder);
export const supportsSplitViewBook = (book: string) => splitBooks.has(book);
const verifiedKjvRevision = "v1-c3fb44a9f76fde4c5000297e";

function displayAnchor(catalog: PassageCatalog, passage: PassageReference) {
  return bookName(passage.book, catalog) + " " + passage.chapter + (passage.verse ? ":" + passage.verse : "");
}

async function exitDestination(
  source: PassageCatalog, original: PassageReference, kjv: PassageCatalog,
  passage: PassageReference, returnEdition: string,
) {
  if (returnEdition === source.lookup.edition) return { edition: returnEdition, passage: original };
  const fallback = { edition: "kjv", passage };
  if (returnEdition === "kjv") return fallback;
  const target = await getPreviewEdition(returnEdition).catch(() => null);
  if (!target) return fallback;
  if (!passage.verse) {
    const result = await target.lookup.getChapter(chapterAddress(passage));
    return result.ok ? { edition: returnEdition, passage } : fallback;
  }
  const reference = await resolveFromKjv(kjv, target, readerLocation(passage));
  const equivalent = reference && parseReaderLocation(reference);
  return equivalent ? { edition: returnEdition, passage: equivalent } : fallback;
}

export async function readSplitView(source: PassageCatalog, request: PassageReference, returnEdition: string) {
  const original = { book: request.book, chapter: request.chapter, verse: request.verse };
  if (!supportsSplitViewBook(original.book)) return null;
  const [kjv, greek] = await Promise.all([getPreviewEdition("kjv"), getPreviewEdition("grctr")]);
  if (kjv.lookup.revision !== verifiedKjvRevision || greek.lookup.revision !== greekManifest.revision) return null;
  const anchor = original.verse ? await resolveKjvAnchor(source, kjv, readerLocation(original)) : null;
  const requested = (anchor && parseReaderLocation(anchor.reference)) || original;
  const address = chapterAddress(requested);
  const [left, right] = await Promise.all([kjv.lookup.getChapter(address), greek.lookup.getChapter(address)]);
  if (!left.ok || !right.ok) return null;
  const rows = pairSplitVerses(left.value, right.value);
  const selected = requested.verse && rows.find(row => row.label === requested.verse);
  const passage = { ...requested, verse: selected ? selected.label : undefined };
  const label = displayAnchor(kjv, requested);
  const native = displayAnchor(source, original);
  const sourceLabel = source.lookup.edition.toUpperCase() + " " + native;
  const message = requested.verse && !selected
    ? "The exact comparison verse is unavailable. Showing the chapter with no verse selected."
    : anchor?.correspondence === "different"
      ? sourceLabel + " has a different verse boundary. Comparing KJV and Greek TR at the same number, " + label + "."
      : anchor?.correspondence === "unverified"
        ? "The match to " + sourceLabel + " is unverified. Comparing KJV and Greek TR at the same number, " + label + "."
        : anchor?.correspondence === "mapped" && anchor.reference !== readerLocation(original)
          ? sourceLabel + " corresponds to " + label + " in KJV."
          : !anchor && source.lookup.edition !== "kjv" && source.lookup.edition !== "grctr"
            ? "Comparing the same chapter number, " + label + ". Chapter boundaries can vary by edition."
            : undefined;
  const exit = await exitDestination(source, original, kjv, passage, returnEdition);
  // Use only shared chapters for the picker and the previous/next arrows.
  const catalog: PassageCatalog = {
    ...kjv,
    bookOrder: greek.bookOrder,
    books: Object.fromEntries(greek.bookOrder.map(book => {
      const shared = new Set(greek.books[book]?.chapters.map(chapter => chapter.number));
      return [book, { chapters: kjv.books[book]?.chapters.filter(chapter => shared.has(chapter.number)) ?? [] }];
    })),
  };
  return { catalog, passage, rows, message, exit, returnEdition };
}

export type SplitReading = NonNullable<Awaited<ReturnType<typeof readSplitView>>>;
