import test from "node:test";
import assert from "node:assert/strict";
import { coverMiss, deal, flip, outcome, sizes } from "./memoryRound.ts";

const names = board => board.deck.map(p => p.name);
const pick = (b, i, j) => flip(flip(b, i), j);
function pair(board) {
  const i = board.deck.findIndex(p => !board.found.includes(p.name));
  return pick(board, i, names(board).lastIndexOf(board.deck[i].name));
}
function miss(board) {
  const i = board.deck.findIndex(p => !board.found.includes(p.name));
  const j = board.deck.findIndex(p => !board.found.includes(p.name) && p.name !== board.deck[i].name);
  return pick(board, i, j);
}

test("all board sizes have exactly two copies per distinct picture and fresh replay pictures", () => {
  assert.deepEqual(sizes, [6, 12, 20]);
  for (const size of sizes) for (const random of [() => 0, () => .999, Math.random]) {
    const board = deal(size, 2, undefined, random);
    assert.equal(board.deck.length, size);
    assert.equal(new Set(names(board)).size, size / 2);
    for (const p of board.deck) assert.equal(board.deck.filter(card => card === p).length, 2);
    const replay = deal(size, 2, board, random);
    assert.ok(names(replay).every(n => !names(board).includes(n)));
    assert.equal(replay.turn, 1);
    assert.equal(deal(size, 2, replay).turn, 0);
    assert.deepEqual(replay.scores, [0, 0]);
  }
});

test("a child cannot match one card with itself or flip a third card during a miss", () => {
  const board = deal(20, 2);
  const open = flip(board, 0);
  assert.equal(flip(open, 0), open);
  assert.equal(flip(board, -1), board);
  const missed = miss(board);
  assert.equal(missed.open.length, 2);
  assert.equal(missed.turn, 0);
  for (let i = 0; i < 20; i++) assert.equal(flip(missed, i), missed);
  const next = coverMiss(missed);
  assert.equal(next.turn, 1);
  assert.deepEqual(next.open, []);
  assert.deepEqual(next.scores, [0, 0]);
  assert.equal(coverMiss(next), next);
});

test("both players score their own pairs and always hand over the turn", () => {
  for (const size of sizes) {
    const first = deal(size, 2);
    for (let board of [first, deal(size, 2, first)]) {
      for (let i = 0; i < size / 2; i++) {
        const current = board.turn;
        const index = board.deck.findIndex(p => !board.found.includes(p.name));
        const open = flip(board, index);
        assert.equal(open.turn, current);
        const next = flip(open, names(board).lastIndexOf(board.deck[index].name));
        assert.equal(next.scores[current], board.scores[current] + 1);
        assert.equal(next.turn, 1 - current);
        assert.equal(next.scores[next.turn], board.scores[next.turn]);
        assert.equal(flip(next, index), next);
        assert.equal(coverMiss(next), next);
        board = next;
      }
      assert.equal(outcome(board), size === 6 ? "Player " + (board.starter + 1) + " wins!" : "It’s a tie!");
    }
  }
});

test("a miss and a match each pass play once, with no points for a miss", () => {
  const one = pair(deal(6, 2));
  assert.equal(one.turn, 1);
  const waiting = miss(one);
  assert.equal(waiting.turn, 1);
  const after = coverMiss(waiting);
  assert.equal(after.turn, 0);
  assert.deepEqual(after.scores, [1, 0]);
  const two = pair(after);
  assert.deepEqual(two.scores, [2, 0]);
  assert.equal(two.turn, 1);
  const last = pair(two);
  assert.deepEqual(last.scores, [2, 1]);
  assert.equal(outcome(last), "Player 1 wins!");
});

test("solo players have unlimited retries", () => {
  for (const size of sizes) {
    let solo = deal(size, 1);
    for (let i = 0; i < 10; i++) solo = coverMiss(miss(solo));
    assert.equal(solo.turn, 0);
    for (let i = 0; i < size / 2; i++) solo = pair(solo);
    assert.equal(outcome(solo), "You found every pair!");
    assert.deepEqual(solo.scores, [size / 2, 0]);
  }
});
