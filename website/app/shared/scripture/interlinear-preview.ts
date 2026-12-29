import indexPin from "../../../staging-assets/interlinear.json";
import { parseInterlinearVerse } from "./interlinear-alignment";
import { resolveTranslationSwitch, type LocatedVerse, type ScriptureResult, type VerifiedPassageAlignment } from "./lookup";
import type { PassageCatalog } from "./PassageBookOptions";
import { getPreviewEdition, readPinnedJson } from "./preview";

type Asset = { path: string; sha256: string };
type ReferenceRule = { revision: string; moves: Record<string, string>; differences: Record<string, string>; sameAddress: boolean };
type AlignmentIndex = {
  format: number;
  offsetUnit: string;
  revisions: { kjv: string; grctr: string };
  referenceMap: Asset;
  chapters: Record<string, Asset | undefined>;
};
type ReferenceMap = {
  format: number;
  kjvRevision: string;
  editionRules: Record<string, ReferenceRule | undefined>;
};

const books = new Set(indexPin.books);
export const supportsInterlinearBook = (book: string) => books.has(book);

function exactVerse(result: ScriptureResult<LocatedVerse>, reference: string) {
  if (!result.ok) return null;
  const { book, chapter, verse } = result.value;
  return verse.text && verse.covers.length === 1 && verse.covers[0] === verse.label
    && reference === [book, chapter, verse.label].join(".") ? result.value : null;
}

let manifest: Promise<AlignmentIndex> | undefined;
function getIndex() {
  manifest ??= readPinnedJson(indexPin.path, indexPin.sha256).then(value => {
    const index = value as AlignmentIndex;
    if (index?.format !== 1 || index.offsetUnit !== "utf16" || !index.chapters || !index.referenceMap) {
      throw new Error("Unexpected Interlinear index");
    }
    return index;
  }).catch((error: unknown) => { manifest = undefined; throw error; });
  return manifest;
}

async function resolveAnchor(source: PassageCatalog, kjv: PassageCatalog, original: string) {
  if (source.lookup.edition === "kjv") return { reference: original, correspondence: "original" as const };
  const unverified = { reference: original, correspondence: "unverified" as const };
  try {
    const index = await getIndex();
    const map = await readPinnedJson(index.referenceMap.path, index.referenceMap.sha256) as ReferenceMap;
    const rule = map?.editionRules?.[source.lookup.edition];
    if (map?.format !== 1 || map.kjvRevision !== kjv.lookup.revision || rule?.revision !== source.lookup.revision) {
      return unverified;
    }
    const request = { kind: "verse", reference: original } as const;
    const destination = rule.moves[original] ?? (rule.sameAddress ? original : null);
    const identity = { source: { edition: source.lookup.edition, revision: source.lookup.revision, request },
      target: { edition: "kjv", revision: kjv.lookup.revision } };
    const related = rule.differences[original];
    const evidence: VerifiedPassageAlignment | null = related ? { ...identity, kind: "different" }
      : destination ? { ...identity, kind: "equivalent", request: { kind: "verse", reference: destination } } : null;
    if (!evidence) return unverified;
    const result = await resolveTranslationSwitch(source.lookup, kjv.lookup, request, evidence);
    if (result.ok && result.value.kind === "equivalent" && result.value.request.kind === "verse") {
      return { reference: result.value.request.reference, correspondence: "mapped" as const };
    }
    if (related) return { reference: original, correspondence: "different" as const, related };
  } catch {
    // The exact same-number reference remains usable with an explicit warning.
  }
  return unverified;
}

async function getGroups(kjv: LocatedVerse, greek: LocatedVerse) {
  const index = await getIndex();
  if (index.revisions?.kjv !== kjv.revision || index.revisions.grctr !== greek.revision) return null;
  const address = [kjv.book, kjv.chapter].join(".");
  const asset = index.chapters[address];
  if (!asset) return null;
  const data = await readPinnedJson(asset.path, asset.sha256) as {
    address: string;
    verses: Record<string, unknown>;
  };
  return data?.address === address
    ? parseInterlinearVerse(data.verses?.[kjv.verse.label], kjv.verse.text, greek.verse.text)
    : null;
}

export async function loadInterlinear(source: PassageCatalog, original: string) {
  const [kjvCatalog, greekCatalog] = await Promise.all([getPreviewEdition("kjv"), getPreviewEdition("grctr")]);
  const anchor = await resolveAnchor(source, kjvCatalog, original);
  const [kjvResult, greekResult] = await Promise.all([
    kjvCatalog.lookup.getVerse(anchor.reference), greekCatalog.lookup.getVerse(anchor.reference),
  ]);
  const kjv = exactVerse(kjvResult, anchor.reference);
  const greek = exactVerse(greekResult, anchor.reference);
  const alignment = kjv && greek ? await getGroups(kjv, greek).catch(() => null) : null;
  return { ...anchor, kjv, greek, alignment };
}
