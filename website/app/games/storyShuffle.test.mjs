import assert from "node:assert/strict";
import test from "node:test";
import { advance, changeStory, choose, complete, opening, stories, undo } from "./shuffleRound.ts";
import { boardsPerGame } from "./children.ts";

function finish(board) {
  return board.deck.reduce((current, _, i) => choose(current, i), board);
}

test("all ten pilot accounts keep their ordered scenes, unique art and Scripture readings", () => {
  assert.equal(stories.length, 10);
  const art = new Set();
  for (const [n, story] of stories.entries()) {
    assert.equal(story.id, "shk-story-" + String(n + 1).padStart(4, "0"));
    assert.ok(story.scenes.length >= 5 && story.scenes.length <= 7);
    for (const [illustration, caption, reading] of story.scenes) {
      art.add(illustration);
      assert.ok(caption.trim());
      assert.match(reading, /\d+:\d+/);
    }
  }
  assert.equal(art.size, 60);
  assert.match(stories[4].scenes[5][2], /15:4/);
  assert.match(stories[4].scenes[6][2], /31:18/);
  assert.match(stories[5].scenes[1][2], /17:4/);
  assert.deepEqual(stories[9].scenes.slice(-3).map(s => s[0]), ["preach", "cyprus", "travel"]);
});

test("dealing every story keeps the pilot intact, even with an identity shuffle", () => {
  const before = JSON.stringify(stories);
  for (const story of stories) {
    for (const draw of [0, .47, .999999]) {
      const board = changeStory(changeStory(opening(), stories[0].id), story.id, () => draw);
      assert.equal(board.story, story);
      const order = story.scenes.map((_, i) => i);
      assert.deepEqual([...board.deck].sort((a, b) => a - b), order);
      assert.notDeepEqual(board.deck, order);
      assert.equal(complete(finish(board)), true);
    }
  }
  assert.equal(JSON.stringify(stories), before);
});

test("incorrect taps keep progress and the cue, undo clears feedback, repeats are harmless", () => {
  const first = opening();
  assert.deepEqual(opening(), first);
  assert.equal(undo(first), first);
  assert.equal(advance(first, false), first);
  assert.equal(changeStory(first, "missing"), first);
  const one = choose(first, 0);
  assert.equal(choose(one, 0), one);
  assert.equal(choose(one, 99), one);
  assert.equal(changeStory(one, stories[0].id), one);
  const retry = choose({ ...one, hint: true }, 3);
  assert.equal(retry.count, 1);
  assert.equal(retry.missed, 3);
  assert.equal(retry.hint, true);
  assert.deepEqual(undo(retry), first);
  const two = choose(retry, 1);
  assert.equal(two.hint, false);
  assert.equal(two.missed, undefined);
  assert.equal(two.count, 2);
  const done = finish(two);
  assert.equal(undo(done), done);
  assert.equal(choose(done, 1), done);
});

test("three different accounts, no repeats in the picker, fresh start on replay", () => {
  let board = opening();
  const played = [];
  for (let i = 0; i < boardsPerGame; i++) {
    assert.deepEqual(board.finished, played);
    for (const previous of played) assert.equal(changeStory(board, previous.id), board);
    played.push(board.story);
    board = advance(finish(board), i === boardsPerGame - 1, () => 0);
  }
  assert.equal(new Set(played).size, 3);
  assert.ok(!played.includes(board.story));
  assert.deepEqual(board.finished, []);
  assert.equal(board.count, 0);
});
