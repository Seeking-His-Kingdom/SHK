import { useSyncExternalStore } from "react";
import { readBibleTranslationPreference, subscribeBibleTranslationPreference } from "../bible-translation-preference";
import { createScriptureLookup } from "./lookup";
import type { ScriptureResult } from "./lookup";
import { bookNamesFromManifest, keyVerseSelections } from "./preview-references";
import kjv from "../../../staging-assets/kjv.json";

declare const __SHK_STAGING__: boolean;

export const scripturePreviewEnabled = __SHK_STAGING__ || import.meta.env.DEV;

export type Reading<T> =
  | { readonly status: "loading" | "unavailable" | "error" }
  | { readonly status: "ready"; readonly value: T };

type DateSelection = { readonly id: string; readonly reference: string };
type PreviewData = {
  readonly versesByDate: Readonly<Record<string, DateSelection | undefined>>;
  readonly references: readonly string[];
};

const noPreference = () => null;
const noSubscription = () => () => {};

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

async function loadPreview(edition: string) {
  if (!scripturePreviewEnabled) throw new Error("Scripture preview is unavailable");
  const localPrefix = "/__shk-scripture-preview/";
  const packagePrefix = __SHK_STAGING__ ? "/scripture/kjv/" + kjv.revision + "/" : localPrefix;
  async function read(path: string) {
    const response = await fetch(path);
    if (!response.ok) throw new Error("Scripture files are unavailable");
    return response;
  }
  const [manifestResponse, dataResponse] = await Promise.all([
    read(packagePrefix + "manifest.json"), read(packagePrefix + "selections.json"),
  ]);
  const manifest: unknown = await manifestResponse.json();
  const lookup = createScriptureLookup(manifest, async (path) => {
    const response = await read((__SHK_STAGING__ ? "/" : localPrefix) + path);
    return new Uint8Array(await response.arrayBuffer());
  });
  if (lookup.edition !== edition) throw new Error("The selected Scripture edition is unavailable");

  const data: PreviewData = await dataResponse.json();
  const bookNames = bookNamesFromManifest(manifest);
  return { lookup, bookNames, versesByDate: data.versesByDate, keyVerses: keyVerseSelections(data.references, bookNames) };
}

const previews = new Map<string, ReturnType<typeof loadPreview>>();

export function getScripturePreview(edition: string) {
  let pending = previews.get(edition);
  if (!pending) {
    pending = loadPreview(edition).catch((error: unknown) => {
      previews.delete(edition);
      throw error;
    });
    previews.set(edition, pending);
  }
  return pending;
}
