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
      const board = changeStory(opening(() => draw), story.id, () => draw);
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
  const first = opening(() => 0);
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
    board = advance(finish(board), i === boardsPerGame - 1, true, () => 0);
  }
  assert.equal(new Set(played).size, 3);
  assert.ok(!played.includes(board.story));
  assert.deepEqual(board.finished, []);
  assert.equal(board.count, 0);
});

test("turning shuffle off keeps the next stories in Bible order with mixed pictures", () => {
  let board = opening(() => 0);
  for (const story of [...stories, stories[0]]) {
    assert.equal(board.story, story);
    assert.notDeepEqual(board.deck, story.scenes.map((_, i) => i));
    board = advance(finish(board), board.finished.length + 1 === boardsPerGame, false);
  }
});

test("manual story picks resume from that story, wrapping and skipping stories already solved", () => {
  let board = advance(finish(opening(() => 0)), false, false);
  board = changeStory(board, stories.at(-1).id);
  assert.equal(advance(finish(board), false, false).story, stories[1]);
  const random = advance(finish(opening(() => 0)), false, undefined, () => .999);
  assert.equal(random.story, stories.at(-1));
});

test("any story can open and each automatic rotation offers all ten across three-round games", () => {
  for (const [i, story] of stories.entries()) {
    const draw = () => (i + .5) / stories.length;
    let board = opening(draw);
    assert.equal(board.story, story);
    for (let cycle = 0; cycle < 3; cycle++) {
      const seen = new Set();
      for (let n = 0; n < stories.length; n++) {
        assert.ok(!board.finished.includes(board.story));
        assert.notDeepEqual(board.deck, board.story.scenes.map((_, index) => index));
        seen.add(board.story);
        const last = board.finished.length + 1 === boardsPerGame;
        board = advance(finish(board), last, undefined, draw);
      }
      assert.deepEqual(seen, new Set(stories));
    }
  }
});

test("changing the story picker only uses the solved story in the rotation", () => {
  const first = opening(() => 0);
  const picked = changeStory(first, stories[3].id);
  const next = advance(finish(picked), false, undefined, () => 0);
  assert.equal(next.story, first.story);
  assert.ok(!next.unseen.includes(picked.story));
  assert.ok(changeStory(next, picked.story.id) === next);
});
