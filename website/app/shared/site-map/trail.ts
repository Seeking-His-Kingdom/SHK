import { matchPath } from "react-router";
import type { NavigationNode } from "./projection";
import { legacyGame } from "../../games/previews.ts";

declare const __SHK_CONTENT__: boolean;
const showPreviews = typeof __SHK_CONTENT__ === "undefined" || __SHK_CONTENT__ || import.meta.env.DEV;

// A coloring bookmark highlights the game. Old game links use the same trail
// as their canonical destination while the hub replaces the legacy URL.
export function siteMapPath({ pathname, search }: { pathname: string; search: string }) {
  if (showPreviews && pathname.startsWith("/games/bible-in-color/")) return "/games/bible-in-color";
  if (showPreviews && pathname.startsWith("/games")) return legacyGame(pathname, search)?.url ?? pathname;
  const preview = new URLSearchParams(search).get("preview");
  return preview ? pathname.replace(/\/$/, "") + "?preview=" + encodeURIComponent(preview) : pathname;
}

export function findSiteMapTrail(nodes: readonly NavigationNode[], pathname: string): string[] {
  for (const node of nodes) {
    if (node.url === pathname) return [node.id];
    // A preview may itself be a collection. Prefer the exact descendant
    // before falling back to the category for unrecognized query values.
    const descendants = findSiteMapTrail(node.children, pathname);
    if (descendants.length > 0) return [node.id, ...descendants];
    if (node.url && !node.url.includes("?") && matchPath(node.url, pathname.split("?")[0]!)) {
      return [node.id];
    }
  }
  return [];
}

// Only visible nodes can be toggled, so the prefix is always their ancestry.
export function toggleSiteMapPath(path: readonly string[], id: string, open: boolean, depth: number) {
  const ancestors = path.slice(0, depth);
  return open ? [...ancestors, id] : ancestors;
}
