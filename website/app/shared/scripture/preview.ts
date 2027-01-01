import { recentReads } from "./recent-reads";
import { useSyncExternalStore } from "react";
import { readBibleTranslationPreference, subscribeBibleTranslationPreference } from "../bible-translation-preference";
import { currentSiteMap } from "../site-map/current";
import { requireDestinationUrl } from "../site-map/projection";
import { favoriteVerseChapters, favoriteVersesEdition } from "./favorite-verse-chapters";
import type { DailyEdition } from "./daily-edition";
import { createScriptureLookup } from "./lookup";
import type { ChapterAnnotationAssets, PassageRequest, ScriptureResult } from "./lookup";
import { bookNamesFromManifest, keyVerseSelections } from "./preview-references";
import { readerLocation, requestLocation } from "./reader-location";
import { kjvSearchCorpusPath, type ScriptureSearchCorpus } from "./scripture-text-search";
import index from "../../../staging-assets/scripture/index.json";
import greek from "../../../staging-assets/strongs-greek.json";
import greekStudy from "../../../staging-assets/greek-study.json";
import hebrew from "../../../staging-assets/strongs-hebrew.json";
import kjvGreek from "../../../staging-assets/kjv-greek-strongs.json";
import kjvHebrew from "../../../staging-assets/kjv-hebrew-strongs.json";
import hebrewConcordance from "../../../staging-assets/kjv-hebrew-concordance.json";
import greekConcordance from "../../../staging-assets/kjv-greek-concordance.json";
import scsPin from "../../../staging-assets/scs-usage.json";
import { strongsIdForLanguage } from "./strongs-catalog";
import { scsProperName, type ScsUsage } from "./scs-search";

declare const __SHK_CONTENT__: boolean;

export const scripturePreviewEnabled = __SHK_CONTENT__ || import.meta.env.DEV;
export const previewEditions = index.editions;

export function previewReaderHref(edition: string, request: PassageRequest): string | null {
  if (!scripturePreviewEnabled) return null;
  const passage = requestLocation(request);
  if (!passage) return null;
  const path = requireDestinationUrl(currentSiteMap, "immersive-bible");
  const query = new URLSearchParams({ edition, ref: readerLocation(passage) });
  return `${path}?${query}`;
}

export type Reading<T> =
  | { readonly status: "loading" | "unavailable" | "error" }
  | { readonly status: "ready"; readonly value: T };

type DateSelection = { readonly id: string; readonly reference: string };
type PreviewData = {
  readonly versesByDate: Readonly<Record<string, DateSelection | undefined>>;
  readonly references: readonly string[];
};
type PreviewManifest = {
  readonly bookOrder: readonly string[];
  readonly books: Readonly<Record<string, { readonly chapters: readonly { readonly number: number; readonly sha256: string }[] }>>;
};

const noPreference = () => null;
const noSubscription = () => () => {};
const prefix = __SHK_CONTENT__ ? "/" : "/__shk-scripture-preview/";

export function usePreviewEdition() {
  return useSyncExternalStore(
    scripturePreviewEnabled ? subscribeBibleTranslationPreference : noSubscription,
    scripturePreviewEnabled ? readBibleTranslationPreference : noPreference,
    noPreference,
  ) ?? "kjv";
}

export function readingFrom<T>(result: ScriptureResult<T>): Reading<T> {
  if (result.ok) return { status: "ready", value: result.value };
  return { status: result.status === "unavailable-text" || result.status === "outside-coverage" ? "unavailable" : "error" };
}

async function read(path: string) {
  const response = await fetch(prefix + path);
  if (!response.ok) throw new Error("Scripture files are unavailable");
  return new Uint8Array(await response.arrayBuffer());
}

let kjvSearchCorpus: Promise<ScriptureSearchCorpus> | undefined;
export function getKjvSearchCorpus() {
  kjvSearchCorpus ??= (async () => {
    const pin = previewEditions.find(edition => edition.id === "kjv");
    if (!pin) throw new Error("The KJV edition is unavailable");
    const bytes = await read(kjvSearchCorpusPath(pin.revision));
    const corpus = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as ScriptureSearchCorpus;
    if (corpus?.format !== 1 || corpus.edition !== pin.id || corpus.revision !== pin.revision
      || corpus.manifestSha256 !== pin.manifestSha256 || !Array.isArray(corpus.verses) || !corpus.verses.length
      || !corpus.verses.every(row => Array.isArray(row) && row.length === 2
        && typeof row[0] === "string" && typeof row[1] === "string")) {
      throw new Error("The KJV search data does not match the current edition");
    }
    return corpus;
  })().catch((error: unknown) => {
    kjvSearchCorpus = undefined;
    throw error;
  });
  return kjvSearchCorpus;
}

let speechIndex: Promise<unknown> | undefined;
export function getSpeechChapterIndex() {
  speechIndex ??= read("scripture/red-letter-chapters.v1.json")
    .then(bytes => JSON.parse(new TextDecoder().decode(bytes)) as unknown)
    .catch((error: unknown) => { speechIndex = undefined; throw error; });
  return speechIndex;
}

export async function readPinnedJson(path: string, expected: string): Promise<unknown> {
  const bytes = await read(path);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const sha256 = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
  if (sha256 !== expected) throw new Error("Scripture files could not be verified");
  return JSON.parse(new TextDecoder().decode(bytes));
}

export type StrongsEntry = {
  readonly id: string;
  readonly lemma_unicode: string | null;
  readonly lemma_translit: string | null;
  readonly definition: string | null;
  readonly kjv_def: string | null;
  readonly partsOfSpeech?: readonly string[];
};

const strongsDictionaries = { greek, hebrew };
export type StrongsLanguage = keyof typeof strongsDictionaries;
type StrongsDictionary = {
  readonly entries: Readonly<Record<string, StrongsEntry | undefined>>;
  readonly partsOfSpeech?: Readonly<Record<string, readonly string[] | undefined>>;
};
const dictionaries = new Map<StrongsLanguage, Promise<StrongsDictionary>>();

export async function getStrongsDictionary(language: StrongsLanguage) {
  if (!scripturePreviewEnabled) throw new Error("Scripture preview is unavailable");
  const asset = strongsDictionaries[language];
  let dictionary = dictionaries.get(language);
  if (!dictionary) {
    dictionary = readPinnedJson(asset.path, asset.sha256).then(payload => payload as StrongsDictionary)
      .catch((error: unknown) => {
        dictionaries.delete(language);
        throw error;
      });
    dictionaries.set(language, dictionary);
  }
  return dictionary;
}

export async function getStrongsEntry(language: StrongsLanguage, value: string) {
  const id = strongsIdForLanguage(value, language);
  if (!id || Number(id.slice(1)) > strongsDictionaries[language].entryCount) return null;
  const data = await getStrongsDictionary(language);
  const entry = data.entries[id];
  const partsOfSpeech = data.partsOfSpeech?.[id];
  return entry && partsOfSpeech ? { ...entry, partsOfSpeech } : entry ?? null;
}

type ScsAsset = { path: string; sha256: string };
const recentUsage = recentReads<string, ScsUsage>(2);

export function getStrongsUsage(path: string, sha256: string) {
  return recentUsage(path + ":" + sha256, () => readPinnedJson(path, sha256) as Promise<ScsUsage>);
}

type ScsManifest = {
  edition: string;
  readingRevision: string;
  revision: string;
  languages: Record<StrongsLanguage, ScsAsset>;
  sources: { dictionaries: Record<StrongsLanguage, ScsAsset> };
};

let scsData: ReturnType<typeof loadScsData> | undefined;

type GreekLexicalEvidence = Readonly<Record<string, { lexicalCodes: readonly string[] } | undefined>>;
type GreekStudyIndex = {
  format: number;
  offsetUnit: string;
  evidence: ScsAsset;
  editions: { grctr: { edition: string; revision: string; chapters: Readonly<Record<string, ScsAsset | undefined>> } };
};
let greekStudyIndex: Promise<GreekStudyIndex> | undefined;

export function getGreekStudyIndex() {
  greekStudyIndex ??= readPinnedJson(greekStudy.path, greekStudy.sha256).then(value => value as GreekStudyIndex)
    .catch((error: unknown) => { greekStudyIndex = undefined; throw error; });
  return greekStudyIndex;
}

async function loadGreekNameEvidence() {
  const study = await getGreekStudyIndex();
  return readPinnedJson(study.evidence.path, study.evidence.sha256) as Promise<GreekLexicalEvidence>;
}

async function loadScsData() {
  const index = await readPinnedJson(scsPin.path, scsPin.sha256) as ScsManifest;
  if (index.edition !== "kjv" || index.revision !== scsPin.revision || index.readingRevision !== kjvGreek.revision ||
      index.readingRevision !== kjvHebrew.revision) throw new Error("SCS requires the pinned KJV edition");
  return Promise.all((["greek", "hebrew"] as const).map(async language => {
    if (index.sources.dictionaries[language].sha256 !== strongsDictionaries[language].sha256) {
      throw new Error("SCS data does not match its dictionary");
    }
    const { path, sha256 } = index.languages[language];
    const [dictionary, usage, evidence] = await Promise.all([
      getStrongsDictionary(language),
      getStrongsUsage(path, sha256),
      language === "greek" ? loadGreekNameEvidence() : null,
    ]);
    const entries = Object.values(dictionary.entries).flatMap(entry => {
      if (!entry) return [];
      const labels = dictionary.partsOfSpeech?.[entry.id];
      // STEPBible's N: prefix marks names, including titles and gentilics.
      const isName = evidence?.[entry.id]?.lexicalCodes.some(code => /(?:^|[+/]\s*)N:/u.test(code));
      return [{ ...entry, partsOfSpeech: isName ? [...(labels ?? []), scsProperName] : labels }];
    });
    return { language, entries, usage };
  }));
}

export function getScsData() {
  if (!scripturePreviewEnabled) return Promise.reject(new Error("SCS data is unavailable"));
  scsData ??= loadScsData().catch((error: unknown) => {
    scsData = undefined;
    throw error;
  });
  return scsData;
}

export type StrongsConcordanceEntry = {
  readonly occurrences: number;
  readonly verses: readonly (readonly [book: string, chapter: number, verse: string, occurrences: number])[];
};

type ConcordanceIndex = {
  edition: string;
  revision: string;
  wordLinksSha256: string;
  shards: Readonly<Record<string, { path: string; sha256: string } | undefined>>;
};
type ConcordanceShard = Readonly<Record<string, StrongsConcordanceEntry | undefined>>;
const concordancePins = { greek: greekConcordance, hebrew: hebrewConcordance };
const concordanceIndexes = new Map<StrongsLanguage, Promise<ConcordanceIndex>>();
const readShard = recentReads<string, ConcordanceShard>(8);

export async function getStrongsConcordance(language: StrongsLanguage, id: string): Promise<StrongsConcordanceEntry | null> {
  if (!/^[GH]\d{4}$/.test(id) || !scripturePreviewEnabled) return null;
  const pin = concordancePins[language];
  const wordLinks = kjvWordLinks[language];
  let pending = concordanceIndexes.get(language);
  if (!pending) {
    pending = readPinnedJson(pin.path, pin.sha256).then(payload => {
      const index = payload as ConcordanceIndex;
      if (index.edition !== wordLinks.edition || index.revision !== wordLinks.revision || index.wordLinksSha256 !== wordLinks.sha256) {
        throw new Error("The concordance does not match the KJV word links");
      }
      return index;
    }).catch((error: unknown) => {
      concordanceIndexes.delete(language);
      throw error;
    });
    concordanceIndexes.set(language, pending);
  }
  const asset = (await pending).shards[id.slice(1, 3)];
  if (!asset) return null;
  const shard = await readShard(asset.path + ":" + asset.sha256,
    () => readPinnedJson(asset.path, asset.sha256) as Promise<ConcordanceShard>);
  return shard[id] ?? null;
}

const kjvWordLinks = { greek: kjvGreek, hebrew: kjvHebrew };
const annotatedKjv = new Map<StrongsLanguage, Promise<ReturnType<typeof createScriptureLookup>>>();

function loadWordLinks(language: StrongsLanguage, manifest: unknown, manifestSha256: string, reference: string) {
  const pin = kjvWordLinks[language];
  let pending = annotatedKjv.get(language);
  if (!pending) {
    pending = readPinnedJson(pin.path, pin.sha256).then(payload => {
      const layer = payload as {
        edition: string;
        revision: string;
        readingManifestSha256: string;
        chapters: ChapterAnnotationAssets;
      };
      if (layer.edition !== pin.edition || layer.revision !== pin.revision
        || layer.readingManifestSha256 !== manifestSha256) {
        throw new Error("Strong’s word links do not match the KJV text");
      }
      return createScriptureLookup(manifest, read, layer.chapters);
    }).catch((error: unknown) => {
      annotatedKjv.delete(language);
      throw error;
    });
    annotatedKjv.set(language, pending);
  }
  return pending.then(lookup => lookup.getStrongs(reference));
}

async function loadEdition(id: string) {
  if (!scripturePreviewEnabled) throw new Error("Scripture preview is unavailable");
  const edition = previewEditions.find(item => item.id === id);
  if (!edition) throw new Error("The selected Scripture edition is unavailable");

  const manifestPath = "scripture/" + id + "/" + edition.revision + "/manifest.json";
  const payload = await readPinnedJson(manifestPath, edition.manifestSha256);
  const lookup = createScriptureLookup(payload, read);
  if (lookup.edition !== id || lookup.revision !== edition.revision) throw new Error("Unexpected Scripture edition");

  // The shared reader validates the manifest before the picker uses its coverage.
  const { books, bookOrder } = payload as PreviewManifest;
  return {
    lookup, bookNames: bookNamesFromManifest(payload), books, bookOrder,
    getWordLinks: id === "kjv" && Object.values(kjvWordLinks).every(pin => pin.revision === edition.revision)
      ? (language: StrongsLanguage, reference: string) => loadWordLinks(language, payload, edition.manifestSha256, reference)
      : undefined,
  };
}

const editions = new Map<string, ReturnType<typeof loadEdition>>();

export function getPreviewEdition(id: string) {
  let pending = editions.get(id);
  if (!pending) {
    pending = loadEdition(id).catch((error: unknown) => {
      editions.delete(id);
      throw error;
    });
    editions.set(id, pending);
  }
  return pending;
}

let curated: Promise<PreviewData> | undefined;

export async function getScripturePreview(edition: string) {
  const preview = await getPreviewEdition(edition);
  if (edition !== "kjv") throw new Error("Curated selections use KJV references");
  curated ??= readPinnedJson(index.selections.path, index.selections.sha256).then(
    payload => payload as PreviewData,
  ).catch((error: unknown) => {
    curated = undefined;
    throw error;
  });
  const data = await curated;
  return { ...preview, versesByDate: data.versesByDate, keyVerses: keyVerseSelections(data.references, preview.bookNames) };
}

export async function getDailyVerse(dateKey: string, edition: DailyEdition) {
  const { versesByDate } = await getScripturePreview("kjv");
  const selection = versesByDate[dateKey];
  if (!selection) return null;
  const { nativeReferences, verifiedSplitEdition } = await import("./split-verse-pairs");
  const pin = previewEditions.find(item => item.id === edition);
  const targets = nativeReferences(edition, selection.id);
  // Keep the printed date reference and the reader link in agreement.
  if (!pin || !verifiedSplitEdition(pin) || targets.length !== 1 || targets[0] !== selection.id) {
    return { selection, verse: { status: "unavailable" } as const };
  }
  const { lookup } = await getPreviewEdition(edition);
  return { selection, verse: readingFrom(await lookup.getVerse(selection.id)) };
}

export async function getFavoriteVerseCollection() {
  const catalog = await getScripturePreview(favoriteVersesEdition);
  return { catalog, chapters: favoriteVerseChapters(catalog, catalog.keyVerses) };
}
