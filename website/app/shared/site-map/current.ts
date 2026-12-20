import snapshot from "./current.json";
import { projectNavigation, type PortableEntry } from "./projection";
import { createDestinationSearch } from "./search";

export const currentSiteMap: readonly PortableEntry[] = snapshot.entries as PortableEntry[];

export function getSiteNavigation() {
  return projectNavigation(currentSiteMap);
}

let search: ReturnType<typeof createDestinationSearch> | undefined;

export function searchDestinations(query: string) {
  search ??= createDestinationSearch(currentSiteMap);
  return search(query);
}
