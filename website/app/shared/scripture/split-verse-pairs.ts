import map from "../../data/split-references.v1.json" with { type: "json" };
import { bibleBookSections } from "./book-catalog.ts";
import type { ScriptureChapter } from "./lookup";
import type { PassageCatalog } from "./PassageBookOptions";
import type { PassageVerse } from "./PassageVerses";
import { chapterAddress, parseReaderLocation } from "./reader-location.ts";

type Rules = {
  revision: string;
  manifestSha256: string;
  moves: Record<string, string[]>;
  gaps: Record<string, string>;
};
const rules: Readonly<Record<string, Rules>> = map.rules;
const shared: Readonly<Record<string, string[]>> = map.sharedHebrew;
const books = new Map(bibleBookSections.flatMap(section =>
  section.books.map(book => [String(book.id), section.testament] as const)));

export type SplitPair = { left: string; right: string };
export const splitTestament = (book: string) => books.get(book);

export function supportsSplitEdition(id: string, book: string) {
  const testament = splitTestament(book);
  return !!testament && Object.hasOwn(rules, id) && (id !== "wlc" || testament === "old")
    && (id !== "grctr" || testament === "new");
}

export function verifiedSplitEdition(edition: { id: string; revision: string; manifestSha256: string }) {
  const rule = rules[edition.id];
  return rule?.revision === edition.revision && rule.manifestSha256 === edition.manifestSha256;
}

export function splitPair(book: string, source: string, left?: string | null, right?: string | null): SplitPair {
  const primary = left && supportsSplitEdition(left, book) ? left : source;
  const original = splitTestament(book) === "old" ? "wlc" : "grctr";
  return { left: primary, right: right && right !== primary && supportsSplitEdition(right, book)
    ? right : primary === original ? "kjv" : original };
}

export function changeSplitSide(pair: SplitPair, side: keyof SplitPair, id: string): SplitPair {
  return id === pair[side === "left" ? "right" : "left"]
    ? { left: pair.right, right: pair.left } : { ...pair, [side]: id };
}

// All comparisons use the same numbered rows, even when neither column is KJV.
export function nativeReferences(id: string, anchor: string): readonly string[] {
  const rule = rules[id];
  if (!rule || !supportsSplitEdition(id, anchor.split(".")[0]!) || rule.gaps[anchor]) return [];
  return rule.moves[anchor] ?? [anchor];
}

const reverse = new Map<string, string[]>();
for (const [id, rule] of Object.entries(rules)) {
  for (const [anchor, targets] of Object.entries(rule.moves)) {
    for (const ref of targets) {
      const key = id + ":" + ref;
      reverse.set(key, [...reverse.get(key) ?? [], anchor]);
    }
  }
}

export function comparisonAnchors(id: string, ref: string): readonly string[] {
  if (id === "wlc" && shared[ref]) return shared[ref];
  const moved = reverse.get(id + ":" + ref);
  if (moved) return moved;
  return nativeReferences(id, ref).includes(ref) ? [ref] : [];
}

export type SplitCell = {
  readings: PassageVerse[];
  gap?: string;
  shared?: readonly string[];
  context?: string;
};

export async function readSplitColumn(catalog: PassageCatalog, chapter: ScriptureChapter) {
  const id = catalog.lookup.edition;
  const rule = rules[id];
  if (!rule || rule.revision !== catalog.lookup.revision || !supportsSplitEdition(id, chapter.book)) {
    throw new Error("Split View requires a verified edition");
  }
  const base = chapter.book + "." + chapter.chapter;
  const anchors = chapter.verses.map(verse => base + "." + verse.label);
  const targets = anchors.map(anchor => nativeReferences(id, anchor));
  const required = new Set(targets.flat().map(ref => chapterAddress(parseReaderLocation(ref)!)));
  // Keep note-only source records available even if the chapter has no readable counterpart.
  if (anchors.some(anchor => rule.gaps[anchor] === "note-only")) required.add(base);
  const verses = new Map<string, PassageVerse>();
  await Promise.all([...required].map(async address => {
    const result = await catalog.lookup.getChapter(address);
    if (!result.ok) throw new Error("Missing comparison chapter");
    const { book, chapter, verses: rows } = result.value;
    for (const verse of rows) verses.set(address + "." + verse.label, { book, chapter, verse });
  }));

  const cells = anchors.map((anchor, index): SplitCell => {
    const gap = rule.gaps[anchor];
    if (gap) {
      const note = gap === "note-only" ? verses.get(anchor) : undefined;
      return { readings: note ? [note] : [], gap };
    }
    const readings = targets[index]!.map(ref => {
      const row = verses.get(ref);
      if (!row?.verse.text.trim()) throw new Error("Missing verified comparison verse");
      return row;
    });
    const context = map.context.find(item => item.edition === id && item.anchor === anchor)?.relatedNative;
    return { readings, context, shared: id === "wlc" ? shared[targets[index]![0]!] : undefined };
  });
  // Numbered Hebrew Psalm headings have no English verse counterpart.
  const headings = id === "wlc" && chapter.book === "PSA"
    ? [...verses].filter(([ref]) => !comparisonAnchors(id, ref).length).map(([, row]) => row) : [];
  return { cells, headings };
}
