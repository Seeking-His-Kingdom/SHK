import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { URL } from "node:url";
import { test } from "node:test";
import pilot from "../../staging-assets/scripture/curated/subjects.v1.json" with { type: "json" };
import { parseCitation } from "../shared/scripture/citation.ts";
import { categories, createSubjectPools, searchSubjects } from "./gameSubjects.ts";
import { alphabet, board, draw, valid, wordPool } from "./hangman.ts";
import { advance, startMatch } from "./passphrase.ts";
import { drawSubject } from "./twenty.ts";

const games = ["twenty", "passphrase", "hangman"];
const nonBooks = categories.slice(0, -1);
const baseline = createSubjectPools();

test("game selection precedes category filtering, alias lookup and board deduplication", () => {
  const preview = {
    pilotSha256: pilot.metadata.sources.gameSubjects.sha256,
    subjects: [
      { id: "one", category: "People", name: "Mark", qualifier: "John Mark",
        aliases: ["Marcus"], games: ["twenty", "hangman"], reading: "ACT.12.12" },
      { id: "two", category: "People", name: "Thomas", games: ["passphrase", "hangman"] },
    ],
  };
  assert.throws(() => createSubjectPools({ ...preview, pilotSha256: "outdated" }), /Regenerate/);
  const select = createSubjectPools(preview);
  const people = select("twenty", ["People"]);
  assert.equal(people.at(-1).name, "Mark (John Mark)");
  assert.equal(people.at(-1).reference, "Acts 12:12");
  assert.deepEqual(searchSubjects(people, "Marcus"), [people.at(-1)]);
  assert.equal(select("passphrase", ["People"]).at(-1).name, "Thomas");
  assert.equal(select("passphrase", ["People"]).length, people.length);
  assert.deepEqual(wordPool(select("hangman", categories), "Marcus"), ["Mark"]);
  assert.equal(wordPool(select("hangman", categories)).filter(w => w === "Mark").length, 1);
  for (const game of games) {
    assert.deepEqual(select(game, ["Bible books"]), baseline(game, ["Bible books"]));
    assert.equal(baseline(game, categories).length, 94);
  }
});

// The checked local export is deliberately absent in public and CI checkouts.
const path = new URL("../../staging-assets/games/game-subjects.v1.json", import.meta.url);
const preview = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined;
const local = createSubjectPools(preview);
const skip = preview ? false : "No local Game Subjects export";

test("shared game exports keep role labels and evidence private", () => {
  for (const row of [...pilot.subjects, ...(preview?.subjects ?? [])]) {
    assert.ok(!("roles" in row || "role" in row || "roleRef" in row), row.id);
  }
});

test("all local game selections honor every category combination and have unique draws", { skip }, () => {
  const sizes = { twenty: 649, passphrase: 596, hangman: 518 };
  const ids = new Set();
  for (const game of games) {
    const all = local(game, categories);
    assert.equal(local(game, nonBooks).length, sizes[game]);
    assert.equal(all.length, sizes[game] + 66);
    assert.equal(new Set(all.map(s => s.id)).size, all.length);
    assert.equal(new Set(all.map(s => s.name.toLowerCase())).size, all.length);
    assert.deepEqual(local(game, ["Bible books"]), baseline(game, ["Bible books"]));
    for (const item of local(game, nonBooks)) ids.add(item.id);
    for (let mask = 0; mask < 2 ** categories.length; mask++) {
      const allowed = categories.filter((_, i) => mask & (1 << i));
      const pool = local(game, allowed);
      assert.deepEqual(pool, all.filter(s => allowed.includes(s.category)));
      if (game === "hangman") {
        assert.deepEqual(wordPool(pool), [...new Set(pool.map(s => s.playableSpelling))].sort());
      }
    }
    assert.equal(all.some(s => s.name === "Artaxerxes"), game !== "twenty");
    assert.ok(!all.some(s => s.name === "Wound dressings" || s.name === "Ai"));
    assert.ok(all.some(s => s.name === "Anchor"));
    assert.equal(local(game, ["Ideas"]).length, game === "hangman" ? 98 : 100);
  }
  assert.equal(ids.size, 650);
  for (const category of ["Places", "Things", "Ideas", "Events"]) {
    const active = new Set(games.flatMap(game => local(game, [category]).map(s => s.id)));
    assert.equal(active.size, 100, category);
  }
});

test("Twenty Questions resolves each local reading and distinguishes namesakes", { skip }, () => {
  const pool = local("twenty", categories);
  for (const [i, item] of pool.entries()) {
    assert.equal(drawSubject(pool, () => (i + 0.5) / pool.length), item);
    if (item.category === "Bible books") assert.equal(item.reference, undefined);
    else assert.ok(item.reference && parseCitation(item.reference, "KJV"), item.id);
  }
  const things = local("twenty", ["Things"]);
  assert.equal(things.find(s => s.name === "Alabaster box").reference, "Matthew 26:7");
  assert.equal(things.find(s => s.name === "Millstone").reference, "Revelation 18:21");
  assert.equal(things.find(s => s.name === "Ark of the covenant").reference, "Numbers 10:33");
  assert.equal(things.find(s => s.name === "Golden calf").reference, "Exodus 32:3–4");
  const ideas = local("twenty", ["Ideas"]);
  assert.equal(ideas.find(s => s.name === "Courage").reference, "Joshua 1:9");
  assert.equal(ideas.find(s => s.name === "Worship").reference, "Psalms 95:6");
  assert.equal(ideas.find(s => s.name === "Generosity").reference, "2 Corinthians 9:6–7");
  const people = local("twenty", ["People"]);
  const find = name => searchSubjects(people, name);
  assert.deepEqual(find("azariah").map(s => s.reference), ["2 Kings 14:21", "Daniel 1:6"]);
  assert.deepEqual(find("mary").map(s => s.name),
    ["Mary (mother of Jesus)", "Mary Magdalene", "Mary (sister of Martha)"]);
  assert.equal(find("Mary (sister of Martha)")[0].reference, "Luke 10:38–39");
  assert.deepEqual(find("Philip").map(s => s.name), ["Philip (apostle)"]);
  assert.deepEqual(find("Timotheus").map(s => s.name), ["Timothy"]);
  assert.deepEqual(find("cephas").map(s => s.name), ["Peter"]);
  assert.deepEqual(searchSubjects(local("twenty", ["People", "Places"]), "Canaan").map(s => s.name),
    ["Canaan (son of Ham)", "Canaan (region)"]);
});

test("local Passphrase runs a full deck and all Hangman spellings are solvable", { skip }, () => {
  const deck = local("passphrase", categories).map(s => s.name);
  let match = advance(startMatch({ shared: true, seconds: 90, target: 5 }, deck), "reveal", 0);
  for (let i = 0; i < deck.length; i++) {
    assert.equal(match.deck[match.index], deck[i]);
    match = advance(match, "skip", i * 100);
  }
  assert.equal(match.index, 0);
  const entries = local("hangman", categories);
  const words = wordPool(entries);
  assert.equal(words.length, 561);
  assert.equal(wordPool(local("hangman", nonBooks)).length, 514);
  assert.deepEqual(wordPool(entries, "Timotheus"), ["Timothy"]);
  for (const word of words) {
    assert.ok(valid(word) && board(word, alphabet).won, word);
    assert.notEqual(draw(words, word), word);
  }
});
