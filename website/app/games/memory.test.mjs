import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { URL } from "node:url";
import { characters, coverMiss, deal, flip, memoryCatalog, outcome, sizes } from "./memoryRound.ts";

const ids = board => board.deck.map(p => p.id);
const pick = (b, i, j) => flip(flip(b, i), j);
function pair(board) {
  const i = board.deck.findIndex(p => !board.found.includes(p.id));
  return pick(board, i, ids(board).lastIndexOf(board.deck[i].id));
}
function miss(board) {
  const i = board.deck.findIndex(p => !board.found.includes(p.id));
  const j = board.deck.findIndex(p => !board.found.includes(p.id) && p.id !== board.deck[i].id);
  return pick(board, i, j);
}

test("both children can choose from all distinct animal and portrait icons", () => {
  const allowed = memoryCatalog().flat().filter(p => p.kind === "portrait" || p.kind === "animal");
  assert.deepEqual(new Set(characters), new Set(allowed.map(p => p.name)));
  assert.equal(characters.length, new Set(characters).size);
  for (const name of ["Lion", "Panda", "Girl", "Boy"]) assert.ok(characters.includes(name));
});

test("the winning character follows the player through replay, leaving solo and ties alone", () => {
  const icons = ["Girl", "Whale"];
  const finish = board => {
    while (!outcome(board)) board = pair(board);
    return board;
  };
  const first = finish(deal(6, 2));
  assert.equal(outcome(first, icons), "Girl wins!");
  assert.equal(outcome(finish(deal(6, 2, first)), icons), "Whale wins!");
  assert.equal(outcome(finish(deal(12, 2)), icons), "It’s a tie!");
  assert.equal(outcome(finish(deal(6, 1)), icons), "You found every pair!");
});

test("all board sizes have exactly two copies per distinct picture and fresh replay pictures", () => {
  assert.deepEqual(sizes, [6, 12, 20]);
  for (const size of sizes) for (const random of [() => 0, () => .999, Math.random]) {
    const board = deal(size, 2, undefined, random);
    assert.equal(board.deck.length, size);
    assert.equal(new Set(ids(board)).size, size / 2);
    for (const p of board.deck) assert.equal(board.deck.filter(card => card === p).length, 2);
    const replay = deal(size, 2, board, random);
    assert.ok(ids(replay).every(n => !ids(board).includes(n)));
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
        const index = board.deck.findIndex(p => !board.found.includes(p.id));
        const open = flip(board, index);
        assert.equal(open.turn, current);
        const next = flip(open, ids(board).lastIndexOf(board.deck[index].id));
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

test("a matching label never substitutes for a matching picture ID", () => {
  const faces = ["a", "b", "c"].map(id => ({ id, family: id, name: "Tree", image: id + ".webp" }));
  const board = deal(6, 2, undefined, () => 0, memoryCatalog({ faces }).slice(-3));
  const [a, b] = [...new Set(board.deck)];
  const tried = pick(board, board.deck.indexOf(a), board.deck.indexOf(b));
  assert.equal(tried.open.length, 2);
  assert.deepEqual(tried.found, []);
  const next = pair(coverMiss(tried));
  assert.deepEqual(next.found, [a.id]);
  assert.equal(next.turn, 0);
  assert.deepEqual(next.scores, [0, 1]);
});

const local = new URL("../../staging-assets/games/memory.v1.json", import.meta.url);
test("all local faces can be dealt, with one pair per family and fresh families on replay",
  { skip: !existsSync(local) }, () => {
    const preview = JSON.parse(readFileSync(local, "utf8"));
    const catalog = memoryCatalog(preview);
    const all = catalog.flat();
    assert.equal(memoryCatalog().flat().length, 44);
    assert.equal(all.length, 116);
    assert.equal(new Set(all.map(p => p.id)).size, all.length);
    assert.equal(new Set(preview.faces.map(p => p.family)).size, 52);
    assert.equal(catalog.length, 95); // Original and hanging baskets share a family.
    for (const { image, name } of preview.faces) {
      assert.match(image, /^satchel\/[a-z0-9-]+\.webp$/);
      assert.ok(name.trim() && existsSync(new URL(image, local)), image);
    }

    let state = 1;
    const random = () => (state = Math.imul(1664525, state) + 1013904223 >>> 0) / 4294967296;
    const seen = new Set();
    for (const size of sizes) for (const players of [1, 2]) {
      let previous;
      for (let n = 0; n < 150; n++) {
        let board = deal(size, players, previous, random, catalog);
        const prior = new Set(previous?.deck.map(p => p.family));
        assert.equal(board.deck.length, size);
        assert.equal(new Set(board.deck.map(p => p.family)).size, size / 2);
        assert.equal(board.starter, players === 2 ? n % 2 : 0);
        for (const card of new Set(board.deck)) {
          assert.ok(!prior.has(card.family));
          assert.equal(board.deck.filter(p => p === card).length, 2);
          seen.add(card.id);
          board = pair(board);
        }
        assert.ok(outcome(board));
        previous = board;
      }
    }
    assert.equal(seen.size, all.length);
  });
