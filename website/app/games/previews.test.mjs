import { URL } from 'node:url';
import assert from "node:assert/strict";
import test from "node:test";
import { anytimeGames, bibleStoryGames, previews } from "./previews.ts";
import { projectNavigation } from "../shared/site-map/projection.ts";
import { siteMapPath, findSiteMapTrail } from "../shared/site-map/trail.ts";
import snapshot from "../shared/site-map/current.json" with { type: "json" };

test("game previews resolve to their full trail in development and staging", () => {
  const entries = [...snapshot.entries, ...Object.values(previews)];
  assert.equal(new Set(entries.map(e => e.id)).size, entries.length);
  const tree = projectNavigation(entries);
  for (const {url, id, parent_id} of Object.values(previews)) {
    const {pathname, search} = new URL(url,"https://example.org");
    const category = pathname === "/games" ? ["games"] : ["games", parent_id];
    const trail = parent_id === "games" ? ["games", id] : ["games", parent_id, id];
    assert.deepEqual(findSiteMapTrail(tree, siteMapPath({pathname, search: search+"&other=1"})), trail);
    assert.deepEqual(findSiteMapTrail(tree, pathname+"?preview=unknown"), category);
    assert.deepEqual(findSiteMapTrail(projectNavigation(snapshot.entries), url), category);
  }
});

test("the children's destinations are reachable from Games without changing its public navigation", () => {
  const live = projectNavigation(snapshot.entries);
  const tree = projectNavigation([...snapshot.entries, ...Object.values(previews)]);
  for (const id of ["ark-pairs", "fill-the-nets", "creation-homes", "a-window-of-light", "rainbow-of-promise", "joyful-noise", "dress-up", "mend-the-net", "whose-satchel", "story-shuffle", "letters-on-the-move"]) {
    const path = "/games?preview=" + id;
    assert.deepEqual(findSiteMapTrail(tree, path), ["games","childrens-games",id]);
    assert.deepEqual(findSiteMapTrail(live, path), ["games"]);
  }
  assert.deepEqual(findSiteMapTrail(tree, "/games?preview=childrens-games"), ["games","childrens-games"]);
});

test("children’s shelves and the Site Map use the same eleven destinations in story order", () => {
  const anytime = ["joyful-noise", "a-window-of-light", "dress-up", "whose-satchel", "story-shuffle"];
  const bible = ["creation-homes", "ark-pairs", "rainbow-of-promise", "mend-the-net", "fill-the-nets", "letters-on-the-move"];
  const ids = list => list.map(o => o.id);
  assert.deepEqual(ids(Object.values(anytimeGames)), anytime);
  assert.deepEqual(ids(Object.values(bibleStoryGames)), bible);
  const tree = projectNavigation([...snapshot.entries, ...Object.values(previews)]);
  const root = tree.find(entry => entry.id === "games");
  const children = root.children.find(entry => entry.id === "childrens-games");
  assert.deepEqual(ids(children.children), [...anytime, ...bible]);
});
