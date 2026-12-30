import { useSyncExternalStore } from "react";
import { useLocation } from "react-router";
import { previews } from "../../games/previews";
import snapshot from "./current.json";
import { projectNavigation, type PortableEntry } from "./projection";
import { createDestinationSearch } from "./search";

declare const __SHK_STAGING__: boolean;

const showPreviews = import.meta.env.DEV || __SHK_STAGING__;

export const currentSiteMap: readonly PortableEntry[] = showPreviews
  ? [...snapshot.entries as PortableEntry[], ...Object.values(previews)]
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

// Static pages contain the category without a query. Hydrate that same page
// before selecting the game and highlighting its entry in the Site Map.
// React Router supplies subsequent updates, including back/forward navigation.
function useHydratedPreviewLocation() {
  const { pathname, search, key, mask, state } = useLocation();
  const query = useSyncExternalStore(subscribe, () => search, prerenderedSearch);
  // Opening a masked Scripture reading must not remount a keyed game round.
  const gameKey = mask && typeof state?.readerOriginKey === "string" ? state.readerOriginKey : key;
  return { pathname, search: query, key: gameKey };
}

export const usePreviewLocation = (import.meta.env.DEV || __SHK_STAGING__)
  ? useHydratedPreviewLocation
  : useLocation;
