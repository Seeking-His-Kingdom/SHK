import { useSyncExternalStore } from "react";
import { readBibleTranslationPreference, subscribeBibleTranslationPreference } from "../bible-translation-preference";
import { createScriptureLookup } from "./lookup";
import type { ScriptureResult } from "./lookup";
import { bookNamesFromManifest, keyVerseSelections } from "./preview-references";
import index from "../../../staging-assets/scripture/index.json";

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
  return { lookup, bookNames: bookNamesFromManifest(payload), books, bookOrder };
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
