export type PortableEntry = {
  id: string;
  name: string;
  type: "page" | "group";
  parent_id?: string;
  url?: string;
  navigation_visibility: "visible" | "hidden";
};

export type NavigationNode = {
  id: string;
  name: string;
  url?: string;
  children: NavigationNode[];
};

export function projectNavigation(entries: readonly PortableEntry[]): NavigationNode[] {
  const byParent = new Map<string | undefined, PortableEntry[]>();
  for (const entry of entries) {
    const siblings = byParent.get(entry.parent_id) ?? [];
    siblings.push(entry);
    byParent.set(entry.parent_id, siblings);
  }

  function project(parent?: string): NavigationNode[] {
    return (byParent.get(parent) ?? []).flatMap((entry) => {
      const children = project(entry.id);
      const url = entry.navigation_visibility === "visible" ? entry.url : undefined;
      if (!url && children.length === 0) return [];
      return [{ id: entry.id, name: entry.name, ...(url ? { url } : {}), children }];
    });
  }

  return project();
}
