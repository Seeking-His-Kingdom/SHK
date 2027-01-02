import { URL } from 'node:url';
import assert from "node:assert/strict";
import test from "node:test";
import { anytimeGames, bibleStoryGames, previews, gamesFor, gamePaths, legacyGame, withGamePreviews } from "./previews.ts";
import { projectNavigation } from "../shared/site-map/projection.ts";
import { siteMapPath, findSiteMapTrail } from "../shared/site-map/trail.ts";
import snapshot from "../shared/site-map/current.json" with { type: "json" };

test("game previews resolve to their full trail in development and staging", () => {
  const entries = withGamePreviews(snapshot.entries);
  assert.equal(new Set(entries.map(e => e.id)).size, entries.length);
  const tree = projectNavigation(entries);
  for (const {url, id, parent_id} of Object.values(previews)) {
    const {pathname, search} = new URL(url,"https://example.org");
    assert.equal(search, "");
    const trail = parent_id === "games" ? ["games", id] : ["games", parent_id, id];
    assert.deepEqual(findSiteMapTrail(tree, siteMapPath({pathname, search: "?other=1"})), trail);
    if(id==="bible-in-color"){
      assert.deepEqual(findSiteMapTrail(tree, siteMapPath({pathname:pathname+"/creation/3",search:"?mode=free"})),trail);
      assert.deepEqual(findSiteMapTrail(projectNavigation(snapshot.entries),url),[]);
      continue;
    }
    assert.deepEqual(findSiteMapTrail(tree, pathname+"/"), trail);
    assert.deepEqual(findSiteMapTrail(projectNavigation(snapshot.entries), url), []);
  }
});

test("the children's destinations are reachable from Games without changing its public navigation", () => {
  const live = projectNavigation(snapshot.entries);
  const tree = projectNavigation(withGamePreviews(snapshot.entries));
  for (const id of ["ark-pairs", "fill-the-nets", "the-creation-book", "creation-homes", "a-window-of-light", "pieces-of-light", "rainbow-of-promise", "joyful-noise", "memory-match", "dress-up", "guess-the-animal", "mend-the-net", "whose-satchel", "story-shuffle", "letters-on-the-move"]) {
    const path = "/games?preview=" + id;
    assert.deepEqual(findSiteMapTrail(tree, siteMapPath({pathname: "/games",search: "?preview=" + id})), ["games","childrens-games",id]);
    assert.deepEqual(findSiteMapTrail(live, path), ["games"]);
  }
  assert.deepEqual(findSiteMapTrail(tree, previews.children.url), ["games","childrens-games"]);
});

test("Play anytime lists picture games then reading games alphabetically and preserves the coloring link", () => {
  const picture = ["Dress Up", "Joyful Noise", "Memory Match", "Pieces of Light", "Windows of Light"];
  const reading = ["Guess the Animal", "Story Shuffle", "Whose Satchel?"];
  assert.deepEqual(Object.values(anytimeGames).map(game => game.name), [...picture, ...reading]);
  assert.equal(previews.light.url, "/games/children/windows-of-light");
  assert.equal(legacyGame("/games", "?preview=a-window-of-light"), previews.light);
});

test("children’s shelves and the Site Map use the same fifteen destinations in story order", () => {
  const anytime = ["dress-up", "joyful-noise", "memory-match", "pieces-of-light", "a-window-of-light", "guess-the-animal", "story-shuffle", "whose-satchel"];
  const bible = ["the-creation-book", "creation-homes", "ark-pairs", "rainbow-of-promise", "mend-the-net", "fill-the-nets", "letters-on-the-move"];
  const ids = list => list.map(o => o.id);
  assert.deepEqual(ids(Object.values(anytimeGames)), anytime);
  assert.deepEqual(ids(Object.values(bibleStoryGames)), bible);
  const tree = projectNavigation(withGamePreviews(snapshot.entries));
  const root = tree.find(entry => entry.id === "games");
  const children = root.children.find(entry => entry.id === "childrens-games");
  assert.deepEqual(ids(children.children), [...anytime, ...bible]);
});

test("the Site Map places Children’s Games first and lists the same URLs as the game cards", () => {
  const entries = withGamePreviews(snapshot.entries);
  const hubs = projectNavigation(entries).find(node => node.id === "games").children;
  const order = ["childrens-games", "group-games", "quiz-games", "word-games", "misc-games", "daily-games"];
  assert.deepEqual(hubs.map(hub => hub.id), order);
  assert.deepEqual(projectNavigation(snapshot.entries).find(node => node.id === "games").children.map(hub => hub.id), order.slice(1));
  const seen = new Set([previews.children.id]);
  for (const hub of hubs) {
    assert.deepEqual(hub.children.map(game => game.url), gamesFor(hub.id).map(game => game.url));
    for (const game of hub.children) seen.add(game.id);
  }
  assert.deepEqual(seen, new Set(Object.values(previews).map(game => game.id)));
  assert.deepEqual(gamesFor("group-games"), [previews.disciples, previews.questions, previews.passphrase, previews.identity, previews.charades, previews.drawing, previews.imposter]);
  assert.deepEqual(gamesFor("quiz-games"), [previews.order, previews.trivia, previews.scriptle, previews.mentioned, previews.distribution, previews.timeline]);
  assert.deepEqual(gamesFor("word-games"), [previews.hangman, previews.verse, previews.restore, previews.search]);
});

test("every game has a unique static address and its original hub bookmark", () => {
  const pages = Object.values(previews);
  const paths = new Set(gamePaths());
  assert.equal(new Set(pages.map(p => p.url)).size, pages.length);
  for (const game of pages) {
    const hub = game.parent_id === "games" || game.parent_id === "childrens-games" ? "/games" :
      snapshot.entries.find(entry => entry.id === game.parent_id).url;
    assert.match(game.url, /^\/games\/[a-z-]+(?:\/[a-z-]+)?$/);
    assert(paths.has(game.url));
    assert.equal(legacyGame(hub + "/", "?foo=1&preview=" + game.id), game);
    assert.equal(legacyGame(game.url, "?preview=" + game.id), undefined);
  }
  assert.equal(previews.identity.url, "/games/group/who-am-i");
  assert.equal(previews.charades.url, "/games/group/bible-charades");
  assert.equal(previews.drawing.url, "/games/group/bible-drawing");
  assert.equal(previews.imposter.url, "/games/group/imposter");
  assert.equal(legacyGame("/games/quiz", "?preview=who-am-i"), undefined);
  assert.equal(legacyGame("/games/group", "?preview=unknown"), undefined);
});
