import assert from "node:assert/strict";
import test from "node:test";
import { ballot, castVote, result, winner, nightTargets, removeSeat, eliminationLine } from "./round.ts";

const active = [1, 2, 3, 4, 5, 6].map(seat => ({ seat, role: seat === 2 ? "Pharisee" : "Disciple" }));
const voters = [1, 2, 4, 5, 6];

test("night and daytime removals preserve seat numbers and check victory at once", () => {
  assert.deepEqual(nightTargets(active), [1, 3, 4, 5, 6]);
  const morning = removeSeat(active, 3);
  assert.deepEqual(morning.map(p => p.seat), voters);
  assert.equal(winner(morning), null);
  assert.throws(() => removeSeat(morning, 3));
  assert.equal(winner(removeSeat(morning, 2)), "Disciples");
  assert.equal(winner([active[1], active[5]]), "Pharisees");
  assert.equal(winner([active[1], active[5], active[4]]), null);
  assert.equal(winner([active[1], active[1], active[3]]), "Pharisees");
});

test("the optional announcement never adds a role when disabled", () => {
  for (const player of active) {
    assert.equal(eliminationLine(player, false), "Seat " + player.seat + " is out.");
    assert.ok(eliminationLine(player, true).includes(player.role));
  }
});

test("one vote per active seat, no self votes or non-nominees, no partial result", () => {
  const empty = ballot(voters, [1, 2]);
  assert.throws(() => ballot(voters, [1, 3]));
  assert.throws(() => ballot(voters, [2]));
  assert.throws(() => ballot(voters, [1, 1]));
  assert.throws(() => castVote(empty, 1));
  assert.throws(() => castVote(empty, 4));
  assert.throws(() => result(empty, false));
  const complete = [2, 1, 1, 1, 2].reduce(castVote, empty);
  assert.equal(result(complete, false).eliminated, 1);
  assert.throws(() => castVote(complete, 1));
  assert.equal(empty.cast, 0);
  assert.deepEqual(complete, [2, 1, 2, 1, 1].reduce(castVote, empty));
});

test("plurality wins without requiring more than half", () => {
  const first = [2, 1, 2, 4, 5].reduce(castVote, ballot(voters, voters));
  assert.deepEqual(result(first, false), { eliminated: 2, runoff: null, leaders: [2] });
});

test("run off only the leaders with all active voters, then stop after a second tie", () => {
  const all = [1, 2, 3, 4, 5, 6];
  const first = [2, 1, 1, 2, 6, 5].reduce(castVote, ballot(all, all));
  const leaders = result(first, false).runoff;
  assert.deepEqual(leaders, [1, 2]);
  const next = ballot(all, leaders);
  assert.deepEqual(result([2, 1, 1, 2, 1, 2].reduce(castVote, next), true),
    { eliminated: null, runoff: null, leaders: [1, 2] });
  assert.equal(result([2, 1, 1, 1, 1, 2].reduce(castVote, next), true).eliminated, 1);
  const three = [2, 3, 1, 1, 2, 3].reduce(castVote, ballot(all, all));
  assert.deepEqual(result(three, false).runoff, [1, 2, 3]);
});
