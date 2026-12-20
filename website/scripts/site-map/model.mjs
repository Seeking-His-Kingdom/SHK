import { createHash } from "node:crypto";

export const versions = { schema: "1.2.0", generator: 2 };
const idPattern = /^[a-z0-9][a-z0-9_-]*$/u;
const pathPattern = /^\/(?:[a-z0-9][a-z0-9_-]*(?:\/[a-z0-9][a-z0-9_-]*)*\/?)?$/u;
const labelPattern = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} &'’(),.−-]{0,99}$/u;
const digestPattern = /^[a-f0-9]{64}$/u;

export const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const fingerprint = (routes) => sha256(JSON.stringify([...routes].sort()));
export const encode = (value) => JSON.stringify(value, null, 2) + "\n";

export function normalizePath(path) {
  if (typeof path !== "string" || !pathPattern.test(path)) throw new Error("Invalid concrete site path");
  return path.replace(/\/$/u, "") || "/";
}

export function indexHierarchy(entries) {
  const index = new Map();
  for (const entry of entries) {
    if (typeof entry.id !== "string" || !idPattern.test(entry.id) || index.has(entry.id)) {
      throw new Error("Invalid or duplicate site map ID");
    }
    index.set(entry.id, entry);
  }
  const complete = new Set();
  for (const entry of entries) {
    let cursor = entry;
    const chain = new Set();
    while (cursor && !complete.has(cursor.id)) {
      if (chain.has(cursor.id)) throw new Error("Site map hierarchy contains a cycle");
      chain.add(cursor.id);
      if (cursor.parent_id === undefined) break;
      cursor = index.get(cursor.parent_id);
      if (!cursor) throw new Error("Site map parent is missing");
    }
    for (const id of chain) complete.add(id);
  }
  return index;
}

export function withAncestors(ids, index, approveAncestor = () => {}) {
  const keep = new Set(ids);
  for (const id of keep) {
    let parent = index.get(id).parent_id;
    while (parent !== undefined && !keep.has(parent)) {
      const ancestor = index.get(parent);
      approveAncestor(ancestor);
      keep.add(parent);
      parent = ancestor.parent_id;
    }
  }
  return keep;
}

export function requireSafeLabel(name) {
  if (typeof name !== "string" || !labelPattern.test(name) || name !== name.trim()) {
    throw new Error("A public label must be short plain text");
  }
}

function onlyKeys(object, allowed) {
  return object && typeof object === "object" && !Array.isArray(object) &&
    Object.keys(object).every((key) => allowed.includes(key));
}

export function validateSnapshot(snapshot, routes) {
  if (!onlyKeys(snapshot, ["schema_version", "generator_version", "source_sha256", "route_sha256", "entries"]) ||
      snapshot.schema_version !== versions.schema || snapshot.generator_version !== versions.generator ||
      typeof snapshot.source_sha256 !== "string" || !digestPattern.test(snapshot.source_sha256) ||
      snapshot.route_sha256 !== fingerprint(routes) || !Array.isArray(snapshot.entries)) {
    throw new Error("Invalid portable site map metadata or React route fingerprint");
  }
  const paths = new Set();
  const destinations = new Set();
  for (const entry of snapshot.entries) {
    if (!onlyKeys(entry, ["id", "name", "type", "parent_id", "url", "navigation_visibility",
      "searchable", "aliases", "keywords"]) ||
        typeof entry.searchable !== "boolean" ||
        !["page", "group"].includes(entry.type) ||
        !["visible", "hidden"].includes(entry.navigation_visibility)) {
      throw new Error("Invalid portable site map entry");
    }
    requireSafeLabel(entry.name);
    for (const terms of [entry.aliases, entry.keywords]) {
      if (!Array.isArray(terms) || new Set(terms).size !== terms.length ||
          (!entry.searchable && terms.length > 0)) {
        throw new Error("Invalid portable search terms");
      }
      terms.forEach(requireSafeLabel);
    }
    if (entry.url === undefined) {
      if (entry.navigation_visibility !== "hidden" || entry.searchable) {
        throw new Error("A structural entry cannot be a link or search result");
      }
    } else {
      const path = normalizePath(entry.url);
      if (path !== entry.url || paths.has(path) || !routes.has(path)) {
        throw new Error("Portable destination is duplicate, unnormalized or absent from React routes");
      }
      paths.add(path);
      destinations.add(entry.id);
    }
  }
  const index = indexHierarchy(snapshot.entries);
  if (withAncestors(destinations, index).size !== index.size) {
    throw new Error("Portable map contains an unused structural entry");
  }
  return snapshot;
}
