import assert from "node:assert/strict";
import test from "node:test";
import { deal, roster } from "./deal.ts";
import { investigate, nightElimination, nightTargets, otherSeats, removeSeat, winner } from "./round.ts";

const players = ["John", "Peter", "Pharisee", "Disciple", "Disciple", "Disciple"]
  .map((role, i) => ({ role, seat: i + 1 }));

test("every role combination preserves the approved team counts for 6–12 seats", () => {
  for (let count = 6; count <= 12; count++) {
    for (const selected of [[], ["John"], ["Peter"], ["John", "Peter"]]) {
      const roles = deal(count, selected);
      const { pharisees, disciples } = roster(count);
      assert.equal(roles.length, count);
      assert.equal(roles.filter(r => r === "Pharisee").length, pharisees);
      assert.equal(roles.filter(r => r === "Disciple").length, disciples - selected.length);
      for (const role of selected) assert.equal(roles.filter(r => r === role).length, 1);
    }
  }
});

test("John protects another active seat on each night, including repeat saves", () => {
  assert.deepEqual(nightTargets(players), [1, 2, 4, 5, 6]);
  assert.equal(nightElimination(players, 2, 2), null);
  assert.equal(nightElimination(players, 2, 2), null);
  assert.equal(nightElimination(players, 1, 2), 1);
  assert.equal(nightElimination(players, 2), 2);
  assert.throws(() => nightElimination(players, 1, 1));
  assert.throws(() => nightElimination(players, 3));
  assert.throws(() => nightElimination(players, 4, 7));
});

test("Peter sees only the allegiance of another living player", () => {
  assert.equal(investigate(players, 3), true);
  assert.equal(investigate(players, 1), false);
  assert.equal(investigate(players, 5), false);
  assert.throws(() => investigate(players, 2));
  assert.throws(() => investigate(removeSeat(players, 4), 4));
});

test("removed roles cannot act and either special role counts toward Disciple victory", () => {
  const noJohn = removeSeat(players, 1);
  const noPeter = removeSeat(players, 2);
  assert.deepEqual(otherSeats(noJohn, "John"), []);
  assert.throws(() => nightElimination(noJohn, 2, 2));
  assert.deepEqual(otherSeats(noPeter, "Peter"), []);
  assert.throws(() => investigate(noPeter, 3));
  const lastThree = players.slice(0, 3);
  assert.equal(winner(lastThree), null);
  assert.equal(winner(removeSeat(lastThree, 3)), "Disciples");
  assert.equal(winner(removeSeat(lastThree, 2)), "Pharisees");
  assert.equal(winner(removeSeat(lastThree, 1)), "Pharisees");
});
