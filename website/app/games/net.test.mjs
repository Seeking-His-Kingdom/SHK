import assert from "node:assert/strict";
import test from "node:test";
import { cast, catchFish, full, haul, nextFish, varieties } from "./netRound.ts";

test("Match allows immediate retries without losing catches or accepting duplicate fish", () => {
  for (const pattern of varieties) {
    const round = cast("Match");
    round.pattern = pattern;
    round.school = [pattern, ...varieties, pattern, varieties.find(f => f !== pattern)];
    const miss = round.school.findIndex(f => f !== pattern);
    const retry = catchFish(round, miss);
    assert.equal(retry.missed, miss);
    assert.deepEqual(retry.caught, []);
    assert.equal(nextFish(retry), 0);
    const first = catchFish(retry, 0);
    assert.equal(first.missed, undefined);
    assert.deepEqual(catchFish(first, miss).caught, [0]);
    assert.equal(catchFish(first, 0), first);
    assert.equal(catchFish(first, 6), first);
    assert.equal(catchFish(first, -1), first);
    assert.equal(haul(first), first);
  }
});

test("replays change the school and prompt and every hint leads to a catch", () => {
  for (const mode of ["Match","Count"]) {
    let last;
    for (let i = 0; i < 75; i++) {
      let round = cast(mode, last);
      assert.equal(round.school.length, 6);
      assert.equal(new Set(round.school).size, 3);
      assert.equal(round.hauled, false);
      assert.notDeepEqual(round.school, last?.school);
      if (mode === "Match") {
        assert.notEqual(round.pattern, last?.pattern);
        assert.equal(round.target, 3);
        assert.equal(round.school.filter(f => f === round.pattern).length, 3);
      } else {
        assert.notEqual(round.target, last?.target);
        assert.ok([2,3,4,5].includes(round.target));
      }
      for (let n = 0; n < round.target; n++) {
        assert.equal(haul(round), round);
        const hint = nextFish(round);
        assert.ok(Number.isInteger(hint));
        round = catchFish({ ...round, hint }, hint);
        assert.equal(round.hint, undefined);
        assert.equal(round.caught.length, n+1);
      }
      assert.equal(full(round), true);
      assert.equal(nextFish(round), undefined);
      const extra = round.school.findIndex((_, j) => !round.caught.includes(j));
      assert.equal(catchFish(round, extra), round);
      last = haul(round);
      assert.equal(last.hauled, true);
      assert.equal(haul(last), last);
    }
  }
});

test("Count accepts any distinct fish in any order up to the number of spaces", () => {
  for (let target = 2; target <= 5; target++) {
    let round = { ...cast("Count"), target };
    for (const i of [4,2,5,0,3,1]) round = catchFish(round, i);
    assert.deepEqual(round.caught, [4,2,5,0,3].slice(0,target));
    assert.equal(haul(round).hauled, true);
  }
});

test("three nets use three different prompts without requiring harder play", () => {
  for (const mode of ["Match", "Count"]) {
    const first = cast(mode);
    const second = cast(mode, first);
    const third = cast(mode, second, first);
    const prompts = [first, second, third].map(board => board.pattern ?? board.target);
    assert.equal(new Set(prompts).size, 3);
  }
});
