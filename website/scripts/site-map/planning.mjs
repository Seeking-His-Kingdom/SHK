import { stringify } from "yaml";
import { versions } from "./model.mjs";

const labels = new Map([
  ["confirmed", "Launch Confirmed"],
  ["optional", "Launch Optional"],
  ["pending", "Launch Pending"],
  ["future", "Future"],
]);

// Validate the full index before filtering. Never silently drop a broken source link
// or pull an unconfirmed ancestor into Launch to make a descendant fit.
export function deriveLaunch(master, index) {
  const entries = [];
  for (const entry of master.entries) {
    const parent = index.get(entry.parent_id);
    if (entry.canceled) {
      if (entry.launch_scope !== undefined || entry.availability === "enabled" ||
          entry.navigation_visibility === "visible" || entry.indexable || entry.searchable ||
          entry.aliases?.length || entry.keywords?.length ||
          ["partial", "implemented"].includes(entry.implementation_status)) {
        throw new Error("Canceled record has active metadata");
      }
    } else {
      if (!labels.has(entry.launch_scope)) throw new Error("Missing or invalid launch classification");
      if (parent?.canceled) throw new Error("Active record has a canceled parent");
    }
    for (const id of entry.related_pages ?? []) {
      if (id === entry.id || !index.has(id) || index.get(id).canceled) {
        throw new Error("Invalid Master related-page reference");
      }
    }
    if (entry.launch_scope !== "confirmed") continue;
    if (parent && parent.launch_scope !== "confirmed") throw new Error("Unconfirmed Launch parent");

    const item = { id: entry.id, name: entry.name, type: entry.type, launch_scope: "confirmed" };
    for (const key of ["parent_id", "project_refs", "access", "indexable", "notes"]) {
      if (entry[key] !== undefined) item[key] = entry[key];
    }
    const related = entry.related_pages?.filter(id => index.get(id).launch_scope === "confirmed");
    if (related?.length) item.related_pages = related;
    entries.push(item);
  }
  return {
    schema_version: versions.schema,
    project_id: master.project_id,
    map_type: "launch",
    lifecycle_stage: master.lifecycle_stage,
    source_refs: ["SHK_MASTER_SITE_MAP.yaml", "SHK_LAUNCH_PROJECT_MAP_v1.0.0_PREVIEW.md"],
    notes: "Confirmed destinations for first launch. Groups and page families describe scope. " +
      "Individual works, routes, permissions and release timing are separate decisions.",
    entries,
  };
}

const plain = value => value.replace(/[\\<&*_[\x60]/gu, "\\$&").replace(/\r?\n/gu, " ");

function reading(map) {
  const isMaster = map.map_type === "master";
  const title = isMaster ? "Master" : "Launch";
  const active = map.entries.filter(entry => !entry.canceled);
  const names = new Map(active.map(entry => [entry.id, plain(entry.name)]));
  const children = new Map();
  for (const entry of active) {
    if (!children.has(entry.parent_id)) children.set(entry.parent_id, []);
    children.get(entry.parent_id).push(entry);
  }
  const lines = ["# SHK — " + title + " Site Map", "",
    "Private reading view · Schema " + map.schema_version + " · " + active.length + " entries", "",
    map.notes ?? "", ""];
  if (isMaster) {
    for (const [scope, label] of labels) {
      lines.push("- " + label + " · " + active.filter(item => item.launch_scope === scope).length);
    }
    lines.push("", "Canceled records remain in the private Master source and are omitted here.", "");
  }
  lines.push("## Hierarchy", "");
  function visit(parent, indent) {
    for (const item of children.get(parent) ?? []) {
      const state = isMaster ? " · " + labels.get(item.launch_scope) : "";
      const info = item.notes ? " — " + plain(item.notes) : "";
      lines.push(indent + "- **" + names.get(item.id) + "** [" + item.type + "] (\x60" +
        item.id + "\x60)" + state + info);
      if (item.related_pages?.length) {
        lines.push(indent + "  - Related pages include " + item.related_pages.map(id => names.get(id)).join(", ") + ".");
      }
      visit(item.id, indent + "  ");
    }
  }
  visit(undefined, "");
  lines.push("", "## Sources", "", ...(map.source_refs ?? []).map(ref => "- " + ref));
  return lines.join("\n") + "\n";
}

export const planningMarker = name => name.endsWith(".yaml")
  ? "# Generated SHK private Site Map" : "<!-- Generated SHK private Site Map -->";

// Only private, source-backed refreshes write these files. The v1.0.0 filename
// identifies the launch milestone, independently of the schema version.
export function planningFiles({ master, launch }) {
  const launchName = "SHK_LAUNCH_SITE_MAP_v1.0.0";
  if (master.lifecycle_stage !== "post_conversion") {
    throw new Error("Working Launch generation requires a post-conversion, pre-launch Master");
  }
  return [
    { name: "SHK_MASTER_SITE_MAP.md", text: reading(master) },
    { name: launchName + ".yaml", text: stringify(launch, { lineWidth: 105 }) },
    { name: launchName + ".md", text: reading(launch) },
  ].map(file => ({ ...file, text: planningMarker(file.name) + "\n\n" + file.text }));
}
