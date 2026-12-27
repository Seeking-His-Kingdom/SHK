import assert from "node:assert/strict";
import test from "node:test";
import { books } from "./bookOrder.ts";
import { deliver, dropSlot, firstLetter, nextLetter, routes } from "./mailRound.ts";

test("the six envelope titles match SHK’s catalog and have distinct cities and references", () => {
  const expected = { PHP: "Philippi", ROM: "Rome", "1CO": "Corinth", EPH: "Ephesus", COL: "Colossae", "1TH": "Thessalonica" };
  assert.deepEqual(Object.keys(routes).sort(), Object.keys(expected).sort());
  for (const [id, r] of Object.entries(routes)) {
    assert.ok(books.includes(r.book));
    assert.equal(r.city, expected[id]);
    assert.ok(r.address.startsWith(r.book + " 1:"));
    assert.ok(r.recipient.includes(r.city));
    assert.ok(r.note && r.hint && r.source);
    assert.match(r.label, /^[A-Z].+\.$/, r.city + " needs a complete sentence.");
    assert.ok(!r.note.includes(r.city));
  }
});

test("six different letters share one stable board, then replay clears all deliveries", () => {
  for (const draw of [0, .31, .59, .99999]) {
    let board = firstLetter();
    for (let game = 0; game < 2; game++) {
      const cities = board.choices;
      assert.deepEqual([...cities].sort(), Object.keys(routes).sort());
      const seen = [];
      for (let i = 0; i < 6; i++) {
        assert.deepEqual(board.delivered, seen);
        assert.deepEqual(board.choices, cities);
        assert.ok(!seen.includes(board.letter));
        assert.equal(board.hint, false);
        assert.equal(board.missed, undefined);
        assert.equal(nextLetter(board), board);
        assert.equal(deliver(board, "unknown"), board);
        for (const id of cities) {
          if (seen.includes(id)) assert.equal(deliver(board, id), board);
          else if (id !== board.letter) {
            board = deliver({ ...board, hint: true }, id);
            assert.equal(board.missed, id);
            assert.equal(board.hint, true);
            assert.equal(board.solved, false);
          }
        }
        const solved = deliver(board, board.letter);
        assert.equal(solved.solved, true);
        assert.equal(solved.missed, undefined);
        assert.equal(deliver(solved, cities[0]), solved);
        seen.push(board.letter);
        board = nextLetter(solved, () => draw);
      }
      assert.deepEqual(seen.sort(), [...cities].sort());
      assert.equal(board.delivered.length, 0);
    }
  }
});

test("drop targets accommodate both rows and columns and forgive a near miss", () => {
  const first = { left: 10, top: 20, right: 110, bottom: 100 };
  const slots = [first, { ...first, left: 122, right: 222 }, { ...first, top: 112, bottom: 192 }];
  assert.equal(dropSlot(0, 40, slots), 0);
  assert.equal(dropSlot(110, 100, slots), 0);
  assert.equal(dropSlot(117, 60, slots), 1);
  assert.equal(dropSlot(56, 110, slots), 2);
  assert.equal(dropSlot(112, 193, slots), 2);
  assert.equal(dropSlot(240, 300, slots), -1);
  assert.equal(dropSlot(20, 30, []), -1);
});
