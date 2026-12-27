import test from "node:test";
import assert from "node:assert/strict";
import { sections, books, startRound, choose, unplace } from "./bookOrder.ts";

test("approved sections, titles and testament boundary", () => {
  assert.deepEqual(sections.map(s => s.books.length), [5,12,5,5,12,4,1,13,8,1]);
  assert.equal(new Set(books).size, 66);
  assert.deepEqual([0,38,39,65].map(i => books[i]), ["Genesis","Malachi","Matthew","Revelation"]);
});

for (const mode of ["Build the Line","Unscramble"]) {
  test(mode + " preserves the deck on a miss and scores only first tries", () => {
    for (const count of [6,12,24,66]) {
      let r = startRound(mode, count);
      const order = [...r.line, ...r.pool].sort((a,b) => a-b);
      assert.equal(new Set(order).size, count);
      const turns = r.pool.length;
      const build = mode === "Build the Line";
      if (!build) assert.notDeepEqual(r.pool,order);
      while (r.pool.length) {
        const correct = build ? [...r.line,r.pool[0]].sort((a,b) => a-b).indexOf(r.pool[0]) :
          r.pool.indexOf(order[r.line.length]);
        if (r.pool.length === turns) {
          const wrong = choose(r, correct ? 0 : 1);
          assert.deepEqual(wrong, {...r, missed:new Set([build ? r.pool[0] : order[0]]), misses:1, retry:true});
          r = wrong;
        }
        const next = choose(r,correct);
        assert.equal(next.pool.length, r.pool.length-1);
        r = next;
      }
      assert.deepEqual(r.line, order);
      assert.equal(r.firstTry, turns-1);
      assert.equal(choose(r,0),r);
    }
  });
}

test("undo a middle pick without losing later picks, erasing misses or earning extra points", () => {
  let r = {...startRound("Unscramble",6), pool:[0,1,2,3,4,5]};
  r = choose(choose(choose(choose(r,0),1),0),0);
  assert.equal(r.firstTry,2);
  r = unplace(r,1);
  assert.deepEqual(r.line,[0,2]);
  assert.equal(choose(r,0).retry,true);
  r = choose(r,r.pool.indexOf(1));
  assert.deepEqual(r.line,[0,1,2]);
  r = unplace(r,0);
  assert.equal(r.firstTry,1);
  r = choose(r,r.pool.indexOf(0));
  assert.equal(r.firstTry,2);
  assert.deepEqual(r.line,[0,1,2]);
  assert.equal(r.misses,1);
});
