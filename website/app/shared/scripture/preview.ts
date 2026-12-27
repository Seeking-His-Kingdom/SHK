import { useSyncExternalStore } from "react";
import { readBibleTranslationPreference, subscribeBibleTranslationPreference } from "../bible-translation-preference";
import { createScriptureLookup } from "./lookup";
import type { ChapterAnnotationAssets, ScriptureResult } from "./lookup";
import { bookNamesFromManifest, keyVerseSelections } from "./preview-references";
import index from "../../../staging-assets/scripture/index.json";
import greek from "../../../staging-assets/strongs-greek.json";
import kjvGreek from "../../../staging-assets/kjv-greek-strongs.json";

declare const __SHK_STAGING__: boolean;

export const scripturePreviewEnabled = __SHK_STAGING__ || import.meta.env.DEV;
export const previewEditions = index.editions;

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
  readonly books: Readonly<Record<string, { readonly chapters: readonly { readonly number: number }[] }>>;
};

const noPreference = () => null;
const noSubscription = () => () => {};
const prefix = __SHK_STAGING__ ? "/" : "/__shk-scripture-preview/";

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

async function readPinnedJson(path: string, expected: string): Promise<unknown> {
  const bytes = await read(path);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const sha256 = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
  if (sha256 !== expected) throw new Error("Scripture files could not be verified");
  return JSON.parse(new TextDecoder().decode(bytes));
}

export type GreekStrongsEntry = {
  readonly id: string;
  readonly lemma_unicode: string | null;
  readonly lemma_translit: string | null;
  readonly definition: string | null;
  readonly kjv_def: string | null;
};

let greekDictionary: Promise<Readonly<Record<string, GreekStrongsEntry | undefined>>> | undefined;

export async function getGreekStrongsEntry(value: string) {
  const match = /^g?0*([1-9]\d{0,3})$/i.exec(value.trim());
  if (!match?.[1]) return null;
  if (!scripturePreviewEnabled) throw new Error("Scripture preview is unavailable");

  greekDictionary ??= readPinnedJson(greek.path, greek.sha256).then(payload => {
    const { entries } = payload as { entries: Readonly<Record<string, GreekStrongsEntry | undefined>> };
    return entries;
  }).catch((error: unknown) => {
    greekDictionary = undefined;
    throw error;
  });
  return (await greekDictionary)["G" + match[1].padStart(4, "0")] ?? null;
}

let annotatedKjv: Promise<ReturnType<typeof createScriptureLookup>> | undefined;

function loadGreekWordLinks(manifest: unknown, manifestSha256: string, reference: string) {
  annotatedKjv ??= readPinnedJson(kjvGreek.path, kjvGreek.sha256).then(payload => {
    const layer = payload as {
      edition: string;
      revision: string;
      readingManifestSha256: string;
      chapters: ChapterAnnotationAssets;
    };
    if (layer.edition !== kjvGreek.edition || layer.revision !== kjvGreek.revision
      || layer.readingManifestSha256 !== manifestSha256) {
      throw new Error("Greek word links do not match the KJV text");
    }
    return createScriptureLookup(manifest, read, layer.chapters);
  }).catch((error: unknown) => {
    annotatedKjv = undefined;
    throw error;
  });
  return annotatedKjv.then(lookup => lookup.getStrongs(reference));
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
    getGreekWordLinks: id === kjvGreek.edition && edition.revision === kjvGreek.revision
      ? (reference: string) => loadGreekWordLinks(payload, edition.manifestSha256, reference)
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
