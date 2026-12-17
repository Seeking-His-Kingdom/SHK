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
