import assert from "node:assert/strict";
import test from "node:test";
import { boardsPerGame, forAge } from "./children.ts";
import { firstSatchel, guess, nextSatchel, readerAges, stories } from "./satchelRound.ts";

test("six distinct story bundles each give three illustrated, sourced clues", () => {
  const sets = new Set();
  for (const [name, story] of Object.entries(stories)) {
    const items = story.clues.map(clue => clue[0]);
    assert.equal(items.length, 3);
    assert.equal(new Set(items).size, 3);
    sets.add(items.sort().join("|"));
    assert.ok(story.compare in stories && story.compare !== name);
    for (const [, prompt, answer, source] of story.clues) {
      assert.ok(!prompt.includes(name));
      assert.ok(answer.includes(name));
      assert.match(source, /\d+:\d+/);
    }
    assert.ok(!story.hint.includes(name));
    assert.match(story.hintRef, /\d+:\d+/);
  }
  assert.equal(sets.size, boardsPerGame * 2);
  assert.equal(stories.Jonah.compare, "Noah");
  assert.equal(stories.Noah.compare, "Jonah");
});

test("retry keeps the inspected object and hint, only a correct answer advances", () => {
  const board = { ...firstSatchel(() => 0), clue: 2, hint: true };
  assert.equal(nextSatchel(board, false), board);
  assert.equal(guess(board, "Esther"), board);
  for (const name of board.choices.filter(p => p !== board.person)) {
    const miss = guess(board, name);
    assert.deepEqual(miss, { ...board, missed: name });
    assert.equal(nextSatchel(miss, true), miss);
    const hit = guess(miss, board.person);
    assert.equal(hit.solved, true);
    assert.equal(hit.missed, undefined);
    assert.equal(guess(hit, name), hit);
    const next = nextSatchel(hit, false);
    assert.equal(next.clue, 0);
    assert.equal(next.hint, false);
    assert.equal(next.solved, false);
  }
});

test("a game and replay cover all six people with three different choices each time", () => {
  for (let i = 0; i < 30; i++) {
    const random = () => i / 30;
    let board = firstSatchel(random);
    const seen = new Set();
    for (let j = 0; j < 6; j++) {
      assert.equal(new Set(board.choices).size, 3);
      assert.ok(board.choices.includes(board.person));
      assert.ok(board.choices.includes(stories[board.person].compare));
      assert.equal(board.played.length, j % boardsPerGame + 1);
      assert.equal(board.choices.filter(name => guess(board, name).solved).length, 1);
      seen.add(board.person);
      board = nextSatchel(guess(board, board.person), board.played.length === boardsPerGame, undefined, random);
    }
    assert.equal(seen.size, 6);
  }
});

test("parent filtering includes independent readers and all ages", () => {
  const games = [{ ages: readerAges }];
  assert.deepEqual(forAge(games, 6), []);
  for (const age of [7, 10, 12, null]) assert.deepEqual(forAge(games, age), games);
});

test("turning shuffle off follows Bible order for future satchels", () => {
  let board = firstSatchel(() => 0);
  const order = ["Noah", "Moses", "David", "Jonah", "Esther", "Peter"];
  assert.deepEqual(new Set(order), new Set(Object.keys(stories)));
  for (const name of [...order, order[0]]) {
    assert.equal(board.person, name);
    assert.equal(new Set(board.choices).size, 3);
    assert.ok(board.choices.includes(stories[name].compare));
    board = nextSatchel(guess(board, name), board.played.length === boardsPerGame, false);
  }
  const start = firstSatchel(() => 0);
  assert.equal(nextSatchel(guess(start, start.person), false, undefined, () => .999).person, "Peter");
});

test("every person and each answer slot can occur on the first satchel", () => {
  const people = new Set();
  const slots = new Set();
  for (let i = 0; i < 18; i++) {
    const board = firstSatchel(() => (i + .5) / 18);
    people.add(board.person);
    slots.add(board.choices.indexOf(board.person));
    assert.equal(board.solved, false);
    assert.equal(board.played.length, 1);
    assert.equal(new Set(board.choices).size, 3);
  }
  assert.deepEqual(people, new Set(Object.keys(stories)));
  assert.deepEqual(slots, new Set([0, 1, 2]));
});
