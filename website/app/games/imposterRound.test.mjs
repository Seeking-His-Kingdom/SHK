import assert from "node:assert/strict";
import test from "node:test";
import snapshot from "../../staging-assets/games/game-subjects.v1.json" with { type: "json" };
import { categories, createSubjectPools } from "./gameSubjects.ts";
import { advance, cardText, choices, deal, maxImposters, pairs, suggestedCount } from "./imposterRound.ts";

const select = createSubjectPools(snapshot);
const subjects = allowed => select("passphrase", allowed);
const pool = subjects(categories);
const words = choices("No Word", pool);
const decoys = choices("Decoy Word", pool);

test("No Word uses the shared subjects and each decoy pair has two distinct eligible cards in one category", () => {
  assert.deepEqual(words.flat(), pool.map(s => s.name));
  assert.equal(decoys.length, pairs.length);
  assert.equal(new Set(pairs.map(pair => [...pair].sort().join("|"))).size, pairs.length);
  for (const [a, b] of pairs) assert.notEqual(a, b);
  let count = 0;
  for (const category of categories) {
    const eligible = subjects([category]);
    const selection = choices("Decoy Word", eligible);
    assert.ok(selection.length > 1, category);
    count += selection.length;
    assert.ok(selection.flat().every(name => eligible.some(s => s.name === name)));
    assert.deepEqual(choices("No Word", eligible).flat(), eligible.map(s => s.name));
  }
  assert.equal(count, pairs.length);
  assert.deepEqual(choices("Decoy Word", pool.slice(0, 1)), []);
  for (const mode of ["No Word", "Decoy Word"]) assert.throws(() => deal(5, 1, choices(mode, [])), RangeError);
});

test("the suggested count and every override preserve the majority, including at three and twenty players", () => {
  for (const n of [2, 3.5, 21]) assert.throws(() => deal(n, 1, words), RangeError);
  for (const n of [0, 1.5, 3]) assert.throws(() => deal(6, n, words), RangeError);
  for (let players = 3; players <= 20; players++) {
    assert.equal(suggestedCount(players), Math.max(1, Math.floor(players / 4)));
    assert.equal(maxImposters(players), Math.ceil(players / 2) - 1);
    for (let count = 1; count <= maxImposters(players); count++) {
      const round = deal(players, count, words);
      assert.equal(new Set(round.imposters).size, count);
      assert.ok(round.imposters.every(n => n >= 1 && n <= players));
      assert.ok(round.starter >= 1 && round.starter <= players);
      assert.ok(players - count > count);
    }
    assert.throws(() => deal(players, maxImposters(players) + 1, words), RangeError);
  }
});

for (const mode of ["No Word", "Decoy Word"]) {
  test(mode + " deals private cards once, hides interruptions and reveals only after voting", () => {
    let round = deal(9, 3, choices(mode, pool));
    const seen = [];
    for (let player = 1; player <= 9; player++) {
      assert.equal(round.player, player);
      assert.equal(round.stage, "covered");
      assert.equal(cardText(round), undefined);
      for (const action of ["pass", "vote", "reveal"]) assert.equal(advance(round, action), round);
      const showing = advance(round, "show");
      assert.equal(advance(showing, "reveal"), showing);
      const hidden = advance(showing, "cover");
      assert.deepEqual(hidden, round);
      assert.equal(cardText(hidden), undefined);
      const restored = advance(hidden, "show");
      assert.deepEqual(restored, showing);
      const text = cardText(restored);
      const minority = mode === "No Word" ? "You’re the imposter" : round.words[1];
      assert.equal(text, round.imposters.includes(player) ? minority : round.words[0]);
      if (mode === "Decoy Word") assert.ok(round.words.includes(text));
      seen.push(text);
      round = advance(restored, "pass");
    }
    assert.equal(seen.filter(name => name === round.words[0]).length, 6);
    assert.equal(new Set(seen).size, 2);
    assert.equal(round.stage, "clues");
    assert.equal(advance(round, "reveal"), round);
    const vote = advance(round, "vote");
    assert.equal(vote.stage, "vote");
    const results = advance(vote, "reveal");
    assert.equal(results.stage, "results");
    for (const step of [round, vote, results]) {
      assert.equal(cardText(step), undefined);
      assert.equal(advance(step, "show"), step);
    }
    assert.deepEqual(results.imposters, round.imposters);
    assert.deepEqual(results.words, round.words);
  });
}

test("either word can be the decoy and replay avoids the entire previous pair when possible", t => {
  const first = decoys[0];
  t.mock.method(Math, "random", () => 0);
  const flipped = deal(3, 1, [first]);
  assert.deepEqual(flipped.words, [...first].reverse());
  assert.equal(flipped.starter, 1);
  const replay = deal(3, 1, decoys, flipped.words);
  assert.ok(!replay.words.every(word => first.includes(word)));
  assert.equal(replay.stage, "covered");
  assert.equal(replay.player, 1);
  assert.deepEqual(deal(4, 1, words, words[0]).words, words[1]);
  Math.random.mock.mockImplementation(() => .999);
  const original = deal(3, 1, [first], flipped.words);
  assert.deepEqual(original.words, first);
  assert.equal(original.starter, 3);
});
