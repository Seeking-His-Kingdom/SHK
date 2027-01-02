import { useSyncExternalStore } from "react";
import { useLocation } from "react-router";
import { withGamePreviews } from "../../games/previews";
import snapshot from "./current.json";
import { projectNavigation, type PortableEntry } from "./projection";
import { createDestinationSearch } from "./search";

declare const __SHK_CONTENT__: boolean;

const showPreviews = import.meta.env.DEV || __SHK_CONTENT__;

export const currentSiteMap: readonly PortableEntry[] = showPreviews
  ? withGamePreviews(snapshot.entries as PortableEntry[])
  : snapshot.entries as PortableEntry[];

export const parallelGospelsName = snapshot.entries.find(({ id }) => id === "parallel-gospel")?.name ?? "Parallel Gospels";
export const favoriteVersesName = snapshot.entries.find(({ id }) => id === "favorite-verses")?.name ?? "SHK’s Favorite Verses";

const discoverableSiteMap = showPreviews ? currentSiteMap : currentSiteMap.filter(entry => entry.id !== "favorite-verses");

export function getSiteNavigation() {
  // Keep the canonical path available for links while the tool is in protected review.
  return projectNavigation(showPreviews ? discoverableSiteMap : discoverableSiteMap.filter(entry => entry.id !== "strongs-search"));
}

let search: ReturnType<typeof createDestinationSearch> | undefined;

export function searchDestinations(query: string) {
  search ??= createDestinationSearch(discoverableSiteMap);
  return search(query);
}

const subscribe = () => () => {};
const prerenderedSearch = () => "";

// Wait for hydration before resolving query options and legacy game links.
function useHydratedPreviewLocation() {
  const { pathname, search } = useLocation();
  const query = useSyncExternalStore(subscribe, () => search, prerenderedSearch);
  return { pathname, search: query };
}

export const usePreviewLocation = (import.meta.env.DEV || __SHK_CONTENT__)
  ? useHydratedPreviewLocation
  : useLocation;
