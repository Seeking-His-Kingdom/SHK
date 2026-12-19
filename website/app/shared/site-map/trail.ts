import { matchPath } from "react-router";
import type { NavigationNode } from "./projection";

export function findSiteMapTrail(nodes: readonly NavigationNode[], pathname: string): string[] {
  for (const node of nodes) {
    if (node.url && matchPath(node.url, pathname)) return [node.id];
    const descendants = findSiteMapTrail(node.children, pathname);
    if (descendants.length > 0) return [node.id, ...descendants];
  }
  return [];
}

// Only visible nodes can be toggled, so the prefix is always their ancestry.
export function toggleSiteMapPath(path: readonly string[], id: string, open: boolean, depth: number) {
  const ancestors = path.slice(0, depth);
  return open ? [...ancestors, id] : ancestors;
}
