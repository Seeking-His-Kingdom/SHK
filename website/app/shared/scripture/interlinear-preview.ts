import indexPin from "../../../staging-assets/interlinear.json";
import { parseInterlinearVerse } from "./interlinear-alignment";
import type { LocatedVerse, ScriptureResult } from "./lookup";
import type { PassageCatalog } from "./PassageBookOptions";
import { getPreviewEdition, readPinnedJson } from "./preview";
import { resolveKjvAnchor } from "./reader-reference-map";

type Asset = { path: string; sha256: string };
type AlignmentIndex = {
  format: number;
  offsetUnit: string;
  revisions: { kjv: string; grctr: string };
  chapters: Record<string, Asset | undefined>;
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
    if (index?.format !== 1 || index.offsetUnit !== "utf16" || !index.chapters) {
      throw new Error("Unexpected Interlinear index");
    }
    return index;
  }).catch((error: unknown) => { manifest = undefined; throw error; });
  return manifest;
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
  const anchor = await resolveKjvAnchor(source, kjvCatalog, original);
  const [kjvResult, greekResult] = await Promise.all([
    kjvCatalog.lookup.getVerse(anchor.reference), greekCatalog.lookup.getVerse(anchor.reference),
  ]);
  const kjv = exactVerse(kjvResult, anchor.reference);
  const greek = exactVerse(greekResult, anchor.reference);
  const alignment = kjv && greek ? await getGroups(kjv, greek).catch(() => null) : null;
  return { ...anchor, kjv, greek, alignment };
}
