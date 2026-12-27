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
  const board = { ...firstSatchel(), clue: 2, hint: true };
  assert.equal(nextSatchel(board, false), board);
  assert.equal(guess(board, "Jonah"), board);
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
    let board = firstSatchel();
    const seen = new Set();
    for (let j = 0; j < 6; j++) {
      assert.equal(new Set(board.choices).size, 3);
      assert.ok(board.choices.includes(board.person));
      assert.ok(board.choices.includes(stories[board.person].compare));
      assert.equal(board.played.length, j % boardsPerGame + 1);
      assert.equal(board.choices.filter(name => guess(board, name).solved).length, 1);
      seen.add(board.person);
      board = nextSatchel(guess(board, board.person), board.played.length === boardsPerGame, random);
    }
    assert.equal(seen.size, 6);
  }
});

test("parent filtering includes independent readers and all ages", () => {
  const games = [{ ages: readerAges }];
  assert.deepEqual(forAge(games, 6), []);
  for (const age of [7, 10, 12, null]) assert.deepEqual(forAge(games, age), games);
});
