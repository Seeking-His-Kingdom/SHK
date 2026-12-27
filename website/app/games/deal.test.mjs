import assert from "node:assert/strict";
import test from "node:test";
import { ability, deal, roster } from "./deal.ts";

test("a separate host receives no card and every seat has a role", () => {
  for (const [count, expected] of [[6,1], [7,1], [8,2], [9,2], [10,2], [11,2], [12,3]]) {
    assert.deepEqual(roster(count), { pharisees: expected, disciples: count - expected });
    for (let attempt = 0; attempt < 50; attempt++) {
      const roles = deal(count);
      assert.equal(roles.length, count);
      assert.equal(roles.filter(r => r === "Pharisee").length, expected);
      assert.equal(roles.filter(r => r === "Disciple").length, count - expected);
    }
    assert.match(ability("Pharisee", count), expected === 1 ? /on your own/ : /other Pharisees/);
  }
});

test("reject counts outside the playtest table", () => {
  for (const count of [5, 6.5, 13, NaN, Infinity]) assert.throws(() => deal(count), RangeError);
});
