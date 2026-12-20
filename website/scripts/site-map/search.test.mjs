import assert from "node:assert/strict";
import { test } from "node:test";
import { createDestinationSearch } from "../../app/shared/site-map/search.ts";

function page(id, name, extra = {}) {
  return { id, name, type: "page", url: "/" + id, searchable: true,
    navigation_visibility: "visible", aliases: [], keywords: [], ...extra };
}

test("ranks the six direct tiers ahead of corrections and preserves ties", () => {
  const search = createDestinationSearch([
    page("typo", "Bibel"),
    page("child", "Translations", { parent_id: "name" }),
    page("keyword", "Resources", { keywords: ["Bible"] }),
    page("word", "Immersive Bible"),
    page("prefix", "Bible study"),
    page("another", "Bible languages"),
    page("alias", "Scripture", { aliases: ["Bible"], keywords: ["Bible"] }),
    page("name", "Bible", { aliases: ["Bible"], keywords: ["Bible"] }),
  ]);
  const results = search(" BIBLE! ");
  assert.deepEqual(results.map(x => x.id), ["name", "alias", "prefix", "another", "word", "keyword", "child", "typo"]);
  assert.deepEqual(results[6], { id: "child", name: "Translations", url: "/child", parentName: "Bible" });
});

test("accepts reordered word prefixes and mixed fields without dropping unmatched words", () => {
  const search = createDestinationSearch([
    page("tools", "Tools"),
    page("pps", "Proverbs Pair Search", { parent_id: "tools", aliases: ["PPS"], keywords: ["wise sayings"] }),
  ]);
  for (const query of ["P.P.S.", "  pair   PROV ", "search-pair", "pps tools", "sayings pro", "proverbs, wise"]) {
    assert.deepEqual(search(query).map(x => x.id), ["pps"], query);
  }
  for (const query of ["", "  ", "??!", "search unrelated", "psp", "proverbs missing"]) {
    assert.deepEqual(search(query), [], query);
  }
});

test("corrects a single adjacent swap, substitution, missing or extra letter", () => {
  const search = createDestinationSearch([page("bible", "Bible Study")]);
  for (const query of ["Bibel", "bibke", "bble", "bibble", "Bibel study", "stuyd bible"]) {
    assert.equal(search(query)[0]?.id, "bible", query);
  }
  for (const query of ["Bibel stuyd", "bixxe", "ble"]) assert.deepEqual(search(query), [], query);
});

test("menu visibility, search eligibility and route availability are independent", () => {
  const search = createDestinationSearch([
    page("daily", "Daily", { navigation_visibility: "hidden" }),
    page("other", "Daily Devotion", { searchable: false }),
    page("group", "Daily Tools", { type: "group", url: undefined }),
  ]);
  assert.deepEqual(search("Daily").map(x => x.id), ["daily"]);
  assert.deepEqual(search("devotion"), []);
  assert.deepEqual(search("tools"), []);
});
