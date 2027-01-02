import assert from "node:assert/strict";
import test from "node:test";
import cards from "../../staging-assets/games/game-subjects.v1.json" with { type: "json" };
import { categories, createSubjectPools } from "./gameSubjects.ts";
import { changeRound, circleSizes, dealCircle, dealClassic, visibleCard } from "./identityRound.ts";

const subjects = allowed => createSubjectPools(cards)("twenty", allowed);
const people = subjects(["People"]);

test("Who Am I? can use any chosen categories and keeps distinguishing labels", () => {
  const pool = subjects(categories);
  assert.equal(new Set(pool.map(p => p.name)).size, pool.length);
  assert(people.every(p => p.reference && p.name.startsWith(p.playableSpelling)));
  assert(people.some(p => p.name === "Joseph (son of Jacob)"));
  assert(pool.some(p => p.name === "Book of Ruth"));
  for (let mask = 1; mask < 2 ** categories.length; mask++) {
    const selected = categories.filter((_, i) => mask & (1 << i));
    const allowed = subjects(selected);
    const expected = new Set(pool.filter(p => selected.includes(p.category)).map(p => p.id));
    assert.deepEqual(new Set(dealClassic(allowed).deck.map(p => p.id)), expected);
    assert(dealCircle(allowed, 4).deck.every(p => expected.has(p.id)));
  }
});

test("Classic continues without scores or a stop, reshuffling after every card has been used", () => {
  assert.throws(() => dealClassic([]), RangeError);
  for (const pool of [people.slice(0, 1), people.slice(0, 2), subjects(["Things", "Events"])]) {
    let round = dealClassic(pool);
    let previous;
    for (let cycle = 0; cycle < 3; cycle++) {
      const seen = new Set();
      for (let index = 0; index < pool.length; index++) {
        assert.equal(round.stage, "covered");
        assert.equal(visibleCard(round), undefined);
        assert.equal(changeRound(round, "next"), round);
        const shown = changeRound(round, "show");
        const card = visibleCard(shown);
        if (pool.length > 1) assert.notEqual(previous, card.id);
        previous = card.id;
        seen.add(card.id);
        const hidden = changeRound(shown, "cover");
        assert.deepEqual(hidden, round);
        assert.equal(visibleCard(changeRound(hidden, "show")), card);
        assert.equal(changeRound(shown, "got"), shown);
        round = changeRound(shown, "next");
        assert.equal(round.stage, "covered");
        assert.equal(visibleCard(round), undefined);
        assert.equal(changeRound(round, "next"), round);
      }
      assert.equal(seen.size, pool.length);
      assert.equal(round.index, 0);
    }
  }
});

test("each seat gets one persistent subject, shown only to the group during that turn", () => {
  for (const n of [1, 2.5, 13]) assert.throws(() => dealCircle(people, n), RangeError);
  assert.throws(() => dealCircle(people.slice(0, 2), 3), RangeError);
  for (const size of circleSizes) {
    let circle = dealCircle(subjects(categories), size);
    assert.equal(circle.ownDevice, false);
    const deck = circle.deck;
    assert.equal(new Set(deck.map(p => p.id)).size, size);
    for (let i = 0; i < 2 * size; i++) {
      assert.equal(circle.index, i % size);
      assert.equal(visibleCard(circle), undefined);
      assert.equal(changeRound(circle, "got"), circle);
      assert.equal(changeRound(circle, "next"), circle);
      const shown = changeRound(circle, "show");
      assert.equal(visibleCard(shown), deck[i % size]);
      assert.deepEqual(changeRound(shown, "cover"), circle);
      assert.equal(changeRound(shown, "show"), shown);
      circle = changeRound(shown, "next");
    }
  }
});

const turn = (round, result) => changeRound(changeRound(round, "show"), result);

test("correct guesses skip solved seats and only the last solve completes the circle", () => {
  let round = dealCircle(people, 4);
  const original = round.deck;
  for (const [action, next] of [["got", 1], ["next", 2], ["got", 3], ["next", 1], ["got", 3]]) {
    round = turn(round, action);
    assert.equal(round.index, next);
    assert.equal(round.stage, "covered");
    assert.equal(visibleCard(round), undefined);
    assert.equal(round.deck, original);
  }
  assert.deepEqual(round.solved, [true, true, true, false]);
  const end = turn(round, "got");
  assert.equal(end.stage, "finished");
  assert.deepEqual(end.solved, [true, true, true, true]);
  assert.equal(changeRound(end, "show"), end);
});

test("only a confirmed early finish can reveal unsolved subjects", () => {
  const circle = turn(dealCircle(people, 4), "got");
  assert.equal(changeRound(circle, "reveal"), circle);
  const confirm = changeRound(circle, "end");
  assert.equal(confirm.stage, "confirm");
  assert.equal(visibleCard(confirm), undefined);
  assert.deepEqual(changeRound(confirm, "cancel"), circle);
  const end = changeRound(confirm, "reveal");
  assert.equal(end.stage, "finished");
  assert.deepEqual(end.solved, [true, false, false, false]);
  assert.equal(end.deck, circle.deck);
});

test("each independent phone keeps one subject until solved, with no pass or automatic redeal", () => {
  assert.throws(() => dealCircle([], "own"), RangeError);
  const round = dealCircle(people, "own");
  assert.equal(round.ownDevice, true);
  assert.equal(round.deck.length, 1);
  assert.equal(visibleCard(round), undefined);
  assert.equal(changeRound(round, "got"), round);
  const shown = changeRound(round, "show");
  assert.equal(changeRound(shown, "next"), shown);
  const covered = changeRound(shown, "cover");
  assert.equal(visibleCard(covered), undefined);
  assert.equal(visibleCard(changeRound(covered, "show")), round.deck[0]);
  const end = changeRound(shown, "got");
  assert.equal(end.stage, "finished");
  assert.deepEqual(end.solved, [true]);
  assert.equal(changeRound(end, "next"), end);
  assert.equal(changeRound(end, "show"), end);
  const replay = dealCircle(people, "own", end.deck[0]);
  assert.equal(replay.stage, "covered");
  assert.notEqual(replay.deck[0], end.deck[0]);
});

test("ending an independent turn requires confirmation and affects only that device", () => {
  const first = dealCircle(people.slice(0, 1), "own");
  const second = changeRound(dealCircle(people, "own"), "show");
  const confirm = changeRound(first, "end");
  assert.equal(visibleCard(confirm), undefined);
  assert.deepEqual(changeRound(confirm, "cancel"), first);
  const end = changeRound(confirm, "reveal");
  assert.equal(end.stage, "finished");
  assert.deepEqual(end.solved, [false]);
  assert.equal(end.deck[0], people[0]);
  assert.equal(visibleCard(second), second.deck[0]);
});
