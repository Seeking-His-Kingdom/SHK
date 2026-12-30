import test from "node:test";
import assert from "node:assert/strict";
import { alphabet, board, draw, guess, valid, wordPool } from "./hangman.ts";
import { categories, createSubjectPools } from "./gameSubjects.ts";
import { books } from "./bookOrder.ts";

const eligibleSubjects = createSubjectPools().bind(null, "hangman");

test("deduplicate playable names without changing subject identities",()=>{
  const entries=eligibleSubjects(categories);
  const pool=wordPool(entries);
  assert.equal(entries.length,94);
  assert.equal(pool.length,89);
  assert.ok(pool.includes("Joseph") && pool.includes("1 Thessalonians"));
  assert.equal(pool.filter(n=>n.includes("Joseph")).length,1);
  assert.equal(draw([], ""),undefined);
  assert.equal(draw(["A","B"],"A"),"B");
});
test("show punctuation and digits, reveal all matches, ignore repeats",()=>{
  assert.equal(valid("A-B’s 2"),true);
  for(const bad of ["", "123", "a_","a".repeat(49),"日"]) assert.equal(valid(bad),false);
  const word="1 John - Noon!";
  const letters=guess(word,"","o");
  assert.equal(board(word,letters).masked,"1 _O__ - _OO_!");
  assert.equal(guess(word,letters,"O"),letters);
  assert.equal(guess(word,letters,"Enter"),letters);
});
test("win after five misses, lose at six and lock both outcomes",()=>{
  const first="BCDEF";
  const won=guess("A",first,"A");
  assert.equal(board("A",won).won,true);
  assert.equal(guess("A",won,"G"),won);
  const lost=guess("A",first,"G");
  assert.equal(board("A",lost).done,true);
  assert.equal(guess("A",lost,"A"),lost);
  for(const word of books) assert.ok(board(word,[...alphabet].filter(c=>word.toUpperCase().includes(c)).join("")).won);
});

test("aliases find the original spelling without creating extra boards", () => {
  const people = eligibleSubjects(["People"]);
  const titles = eligibleSubjects(["Bible books"]);
  assert.equal(wordPool(eligibleSubjects(categories.slice(0, -1))).length, 27);
  assert.equal(wordPool(titles).length, 66);
  assert.deepEqual(wordPool(titles, "Ruth"), ["Ruth"]);
  assert.deepEqual(wordPool(people, "Cephas"), ["Peter"]);
  assert.deepEqual(wordPool(people, "Saul"), ["Paul", "Saul"]);
  assert.deepEqual(wordPool(people, "Joseph"), ["Joseph"]);
  assert.deepEqual(wordPool(people, "Zaphnath-paaneah"), ["Joseph"]);
  assert.deepEqual(wordPool(titles, "Cephas"), []);
});
