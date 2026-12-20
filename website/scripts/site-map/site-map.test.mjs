import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { test } from "node:test";
import { findSiteMapTrail, toggleSiteMapPath } from "../../app/shared/site-map/trail.ts";
import { stringify } from "yaml";
import { generate, renderReading } from "./master.mjs";
import { encode, validateSnapshot } from "./model.mjs";
import { projectNavigation, requireDestinationUrl } from "../../app/shared/site-map/projection.ts";

test("shortcuts follow Site Map IDs independently of URL, label and menu visibility", () => {
  const daily = { id: "daily", name: "Daily", type: "page", navigation_visibility: "hidden", url: "/daily" };
  const moved = { ...daily, name: "Today", url: "/read/today" };
  const group = { id: "group", name: "Group", type: "group", navigation_visibility: "visible" };
  assert.deepEqual(projectNavigation([moved]), []);
  assert.equal(requireDestinationUrl([daily], "daily"), "/daily");
  assert.equal(requireDestinationUrl([group, moved], "daily"), "/read/today");
  assert.throws(() => requireDestinationUrl([group], "daily"), /Missing Site Map URL.*daily/);
  assert.throws(() => requireDestinationUrl([group], "group"), /Missing Site Map URL.*group/);
});

const syntheticSchema = {
  type: "object",
  required: ["map_type", "entries"],
  properties: {
    map_type: { const: "master" },
    entries: { type: "array", items: { type: "object", required: ["id", "name", "type"],
      properties: {
        availability: { enum: ["enabled", "disabled"] },
        navigation_visibility: { enum: ["visible", "hidden"] },
        implementation_status: { enum: ["not_started", "partial", "implemented", "unknown"] },
        searchable: { type: "boolean" },
        aliases: { type: "array", items: { type: "string" }, uniqueItems: true },
        keywords: { type: "array", items: { type: "string" }, uniqueItems: true },
      } },
    },
  },
};
const page = (id, parent_id, overrides = {}) => ({
  id, name: id, type: "page", ...(parent_id ? { parent_id } : {}),
  url: "/" + id, implementation_status: "partial", access: "public",
  availability: "enabled", navigation_visibility: "visible", ...overrides,
});
const group = (id) => ({ id, name: id, type: "group", access: "public" });
const entries = [
  page("solo"),
  group("group"),
  page("second", "group"),
  page("first", "group"),
  page("hub"),
  page("child", "hub"),
  page("disabled", undefined, { availability: "disabled" }),
  page("child-of-disabled", "disabled"),
  page("hidden", undefined, { navigation_visibility: "hidden" }),
  page("child-of-hidden", "hidden"),
  page("default", undefined, { availability: undefined, navigation_visibility: undefined }),
  page("default-hidden", undefined, { navigation_visibility: undefined }),
  group("empty"),
  { id: "unknown", name: "Unbuilt Canary", type: "page" },
  page("private", undefined, { access: "authenticated", name: "Private Canary" }),
];
const routes = new Set(entries.flatMap((entry) => entry.url ? [entry.url] : []));
const run = (data = entries, paths = routes, fields = {}) => generate(
  Buffer.from(stringify({ map_type: "master", entries: data, ...fields })),
  syntheticSchema,
  paths,
);

test("projects link-only, link with children, expansion-only and omitted groups in source order", () => {
  const { snapshot } = run();
  const tree = projectNavigation(snapshot.entries);
  assert.deepEqual(tree.map((x) => [x.id, x.url, x.children.map((child) => child.id)]), [
    ["solo", "/solo", []], ["group", undefined, ["second", "first"]],
    ["hub", "/hub", ["child"]], ["disabled", undefined, ["child-of-disabled"]],
    ["hidden", undefined, ["child-of-hidden"]],
  ]);
  assert.equal(snapshot.entries.find(({ id }) => id === "hidden").url, "/hidden");
  assert.equal(snapshot.entries.find(({ id }) => id === "default-hidden").navigation_visibility, "hidden");
  for (const omitted of ["default", "empty", "unknown", "private"]) {
    assert.equal(snapshot.entries.some(({ id }) => id === omitted), false);
  }
});

test("keeps private and disabled routes in the private view and discloses only allowed public fields", () => {
  const generated = run(entries, routes, { notes: "private source canary /synthetic/private.yaml" });
  const bytes = encode(generated.snapshot);
  assert.doesNotMatch(bytes, /private|canary|access|availability|implementation_status/iu);
  assert.match(renderReading(generated), /Private Canary/);
  assert.match(renderReading(generated), /\/disabled · partial · disabled/);
  assert.equal(bytes, encode(run(entries, routes, { notes: "private source canary /synthetic/private.yaml" }).snapshot));
  const changed = run(entries.map((entry) => entry.id === "solo" ? { ...entry, navigation_visibility: "hidden" } : entry));
  assert.notEqual(encode(changed.snapshot), bytes);
  assert.equal(projectNavigation(changed.snapshot.entries).some(({ id }) => id === "solo"), false);
});

test("search is opt-in, independent of menu visibility and limited to eligible URLs", () => {
  const generated = run(entries.map(entry => {
    if (entry.id === "hidden") {
      return { ...entry, searchable: true, aliases: ["ABC"], keywords: ["test phrase"] };
    }
    if (entry.id === "solo") return { ...entry, searchable: true };
    return { ...entry, searchable: ["private", "disabled", "group"].includes(entry.id),
      aliases: ["Excluded alias"], keywords: ["Excluded keyword"] };
  }));
  const { snapshot } = generated;
  assert.deepEqual(snapshot.entries.filter(x => x.searchable).map(x => x.id), ["solo", "hidden"]);
  const hidden = snapshot.entries.find(x => x.id === "hidden");
  assert.equal(hidden.navigation_visibility, "hidden");
  assert.deepEqual(hidden.aliases, ["ABC"]);
  assert.deepEqual(hidden.keywords, ["test phrase"]);
  assert.doesNotMatch(encode(snapshot), /Excluded/);
  assert.match(renderReading(generated), /searchable · aliases: ABC · keywords: test phrase/);
  for (const entry of snapshot.entries.filter(x => x.id !== "hidden")) {
    assert.deepEqual(entry.aliases, []);
    assert.deepEqual(entry.keywords, []);
  }
});

test("rejects invalid or ineligible search data in portable snapshots", () => {
  const { snapshot } = run();
  const change = (id, diff) => validateSnapshot({ ...snapshot, entries: snapshot.entries.map(
    entry => entry.id === id ? { ...entry, ...diff } : entry) }, routes);
  assert.throws(() => change("group", { searchable: true }), /structural/);
  assert.throws(() => change("solo", { searchable: null }), /entry/);
  assert.throws(() => change("solo", { keywords: ["hidden"] }), /terms/);
  assert.throws(() => change("solo", { searchable: true, aliases: ["A", "A"] }), /terms/);
  assert.throws(() => change("solo", { searchable: true, keywords: ["<script>"] }), /label/);
});

test("fails closed for visible children of private or unclassified ancestors", () => {
  for (const access of [undefined, "restricted", "authenticated"]) {
    const source = [{ ...group("gate"), access }, page("child", "gate")];
    assert.throws(() => run(source, new Set(["/child"])), /nonpublic/);
    const hidden = [{ ...source[0] }, { ...source[1], navigation_visibility: "hidden" }];
    assert.deepEqual(run(hidden, new Set(["/child"])).snapshot.entries, []);
  }
});

test("rejects invalid YAML and contradictory master data", () => {
  assert.throws(() => generate(Buffer.from("map_type: master\nmap_type: master\nentries: []\n"), syntheticSchema, new Set()), /YAML/);
  assert.throws(() => run([page("solo", undefined, { availability: null })], new Set(["/solo"])), /schema/);
  assert.throws(() => run([page("solo", undefined, { navigation_visibility: "maybe" })], new Set(["/solo"])), /schema/);
  assert.throws(() => run([page("solo"), { ...group("solo") }], new Set(["/solo"])), /duplicate/);
  assert.throws(() => run([page("solo"), page("alias", undefined, { url: "/solo/" })], new Set(["/solo"])), /duplicate/);
  assert.throws(() => run([{ ...group("g"), parent_id: "g" }], new Set()), /cycle/);
  assert.throws(() => run([{ ...group("g"), parent_id: "missing" }], new Set()), /parent/);
  assert.throws(() => run([page("solo", undefined, { url: "https://example.invalid/solo" })], new Set()), /path/);
  assert.throws(() => run([page("solo", undefined, { implementation_status: undefined })], new Set(["/solo"])), /evidence/);
  assert.throws(() => run([], new Set(["/missing"])), /missing/);
});

test("normalizes actual trailing slash and rejects portable shape, hierarchy and route drift", () => {
  const { snapshot } = run([page("solo", undefined, { url: "/solo/" })], new Set(["/solo"]));
  const actual = new Set(["/solo"]);
  assert.equal(snapshot.entries[0].url, "/solo");
  assert.throws(() => validateSnapshot(snapshot, new Set(["/moved"])), /fingerprint/);
  const mutate = (diff) => ({ ...snapshot, entries: [{ ...snapshot.entries[0], ...diff }] });
  assert.throws(() => validateSnapshot(mutate({ notes: "leak" }), actual), /entry/);
  assert.throws(() => validateSnapshot(mutate({ url: undefined }), actual), /structural/);
  assert.throws(() => validateSnapshot(mutate({ parent_id: "solo" }), actual), /cycle/);
  assert.throws(() => validateSnapshot(mutate({ url: "//example.invalid" }), actual), /path/);
});

test("finds true current links and nested ancestors through the projected navigation", () => {
  const entries = [
    page("home", undefined, { url: "/" }),
    group("group"),
    page("hub", "group"),
    page("nested", "hub", { url: "/hub/nested" }),
    page("hidden", "hub", { navigation_visibility: "hidden" }),
    group("empty"),
  ];
  const paths = new Set(["/", "/hub", "/hub/nested", "/hidden"]);
  const { snapshot } = run(entries, paths);
  const tree = projectNavigation(snapshot.entries);
  assert.deepEqual(findSiteMapTrail(tree, "/"), ["home"]);
  assert.deepEqual(findSiteMapTrail(tree, "/hub/"), ["group", "hub"]);
  assert.deepEqual(findSiteMapTrail(tree, "/hub/nested/"), ["group", "hub", "nested"]);
  assert.deepEqual(findSiteMapTrail(tree, "/hub/missing"), []);
  assert.deepEqual(findSiteMapTrail(tree, "/hidden"), []);

  const unhidden = entries.map((entry) => entry.id === "hidden" ?
    { ...entry, navigation_visibility: "visible" } : entry);
  const restored = projectNavigation(run(unhidden, paths).snapshot.entries);
  assert.deepEqual(restored[1].children[0].children.map(({ id }) => id), ["nested", "hidden"]);
  assert.deepEqual(findSiteMapTrail(restored, "/hidden/"), ["group", "hub", "hidden"]);
  assert.deepEqual(projectNavigation(run([group("empty")], new Set()).snapshot.entries), []);
});

test("mobile expansion keeps common ancestors and drops displaced subtrees", () => {
  const tree = projectNavigation([
    group("root"), page("hub", "root"), page("child", "hub"), page("leaf", "child"),
    page("sibling", "root"), page("other", "sibling"), group("second"), page("last", "second"),
  ]);
  const initial = findSiteMapTrail(tree, "/leaf").slice(0, -1);
  assert.deepEqual(initial, ["root", "hub", "child"]);
  const switched = toggleSiteMapPath(initial, "sibling", true, 1);
  assert.deepEqual(switched, ["root", "sibling"]);
  assert.deepEqual(toggleSiteMapPath(switched, "hub", true, 1), ["root", "hub"]);
  assert.deepEqual(toggleSiteMapPath(initial, "hub", false, 1), ["root"]);
  assert.deepEqual(toggleSiteMapPath(initial, "second", true, 0), ["second"]);
  assert.deepEqual(toggleSiteMapPath(initial, "root", false, 0), []);
});
