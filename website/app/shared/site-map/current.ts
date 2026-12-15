import snapshot from "./current.json";
import { projectNavigation, type PortableEntry } from "./projection";

export const currentSiteMap: readonly PortableEntry[] = snapshot.entries as PortableEntry[];

export function getSiteNavigation() {
  return projectNavigation(currentSiteMap);
}
