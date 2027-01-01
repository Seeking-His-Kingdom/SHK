import { recentReads } from "./recent-reads";
import indexPin from "../../../staging-assets/interlinear.json";
import { parseInterlinearVerse, parseInterlinearWords } from "./interlinear-alignment";
import type { LocatedVerse, ScriptureResult } from "./lookup";
import type { PassageCatalog } from "./PassageBookOptions";
import { getGreekStudyIndex, getPreviewEdition, readPinnedJson } from "./preview";
import { resolveKjvAnchor } from "./reader-reference-map";

type Asset = { path: string; sha256: string };
type AlignmentIndex = {
  format: number;
  offsetUnit: string;
  revisions: { kjv: string; grctr: string };
  chapters: Record<string, Asset | undefined>;
};

// A verse needs two verified assets. Keep the last few chapters for nearby verses.
const recentAssets = recentReads<string, unknown>(12);
function readChapterAsset(asset: Asset) {
  return recentAssets(asset.path + ":" + asset.sha256, () => readPinnedJson(asset.path, asset.sha256));
}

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
  const data = await readChapterAsset(asset) as {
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

export async function loadInterlinearWords(greek: LocatedVerse) {
  const [index, catalog] = await Promise.all([getGreekStudyIndex(), getPreviewEdition("grctr")]);
  const { book, chapter, verse } = greek;
  const edition = index?.editions?.grctr;
  const asset = edition?.chapters?.[`${book}.${chapter}`];
  const reading = catalog.books[book]?.chapters.find(({ number }) => number === chapter);
  if (!asset || !reading || greek.edition !== "grctr" || greek.revision !== catalog.lookup.revision
    || index.format !== 1 || index.offsetUnit !== "utf16" || edition.edition !== "grctr") return null;
  const study = await readChapterAsset(asset) as {
    edition: string;
    revision: string;
    book: string;
    chapter: number;
    readingChapterSha256: string;
    verses: Record<string, unknown>;
  };
  if (study?.edition !== "grctr" || study.revision !== edition.revision || study.book !== book || study.chapter !== chapter
    || study.readingChapterSha256 !== reading.sha256) return null;
  return parseInterlinearWords(study.verses?.[verse.label], verse.text);
}
