import test from "node:test";
import assert from "node:assert/strict";
import { bibleBookSections } from "../shared/scripture/book-catalog.ts";
import { sections, books, scopes, practiceSets, startRound, choose, unplace } from "./bookOrder.ts";

test("the SHK quiz uses the approved 66-book sequence, independent of reading edition", () => {
  const expected = [
    "GEN EXO LEV NUM DEU",
    "JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST",
    "JOB PSA PRO ECC SNG",
    "ISA JER LAM EZK DAN",
    "HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL",
    "MAT MRK LUK JHN",
    "ACT",
    "ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM",
    "HEB JAS 1PE 2PE 1JN 2JN 3JN JUD",
    "REV",
  ];
  assert.deepEqual(bibleBookSections.map(s => s.books.map(b => b.id).join(" ")), expected);
  assert.deepEqual(sections, bibleBookSections.map(s => ({name:s.name, books:s.books.map(b => b.name)})));
  assert.deepEqual(books, bibleBookSections.flatMap(s => s.books.map(b => b.name)));
  assert.equal(new Set(books).size, 66);
  assert.deepEqual([0,38,39,65].map(i => books[i]), ["Genesis","Malachi","Matthew","Revelation"]);
});

test("practice sets keep their order and offer valid choices for each mode", () => {
  const broad = ["Whole Bible","Old Testament","New Testament"];
  const eligible = sections.filter(s => s.books.length >= 4);
  const names = ids => ids.map(id => books[id]);
  assert.deepEqual(practiceSets("Testament Sprint"), ["Whole Bible"]);
  assert.deepEqual(practiceSets("Book Groups"), broad);
  assert.deepEqual(practiceSets("Build the Line"), [...broad, ...eligible.map(s => s.name)]);
  assert.deepEqual(names(scopes["Whole Bible"]), books);
  assert.deepEqual(names(scopes["Old Testament"]), books.slice(0,39));
  assert.deepEqual(names(scopes["New Testament"]), books.slice(39));
  for (const section of eligible) assert.deepEqual(names(scopes[section.name]), section.books);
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
