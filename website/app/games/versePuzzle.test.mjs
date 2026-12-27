import test from "node:test";
import assert from "node:assert/strict";
import { matches, moveTile, reference, shuffledIds, tokens } from "./versePuzzle.ts";

test("repeated words with different punctuation and capitalization are interchangeable",()=>{
  const words=tokens("Here, then here.");
  assert.deepEqual(words,["Here","then","here"]);
  assert.equal(matches(words,[2,1,0]),true);
  assert.equal(matches(words,[1,2,0]),false);
  assert.equal(matches(words,[2,1]),false);
});

test("a solved shuffle gets repaired even when the first two words match",()=>{
  const words=tokens("One one two");
  const ids=shuffledIds(words,()=>.999);
  assert.equal(matches(words,ids),false);
  assert.deepEqual([...ids].sort(),[0,1,2]);
});

test("move a tile between neighbors or to either end without losing duplicates",()=>{
  assert.deepEqual(moveTile([1,2],0,0),[0,1,2]);
  assert.deepEqual(moveTile([2,1,0],0,1),[2,0,1]);
  assert.deepEqual(moveTile([2,0,1],2,2),[0,1,2]);
  assert.deepEqual(moveTile([0,1,2],0,-1),[0,1,2]);
});

test("reference hints advance from hidden through book, chapter and verse",()=>{
  const p={book:"Test Book",chapter:3,verse:17};
  assert.deepEqual([0,1,2,3].map(n=>reference(p,n)),["","Test Book","Test Book 3","Test Book 3:17"]);
});
test("all six local KJV selections shuffle and solve with every repeated copy reversed",async()=>{
  const {passages} = await import("./verseSelections.ts");
  assert.equal(passages.length,6);
  for(const {text} of passages){
    const words=tokens(text);
    const ids=shuffledIds(words);
    assert.equal(matches(words,ids),false);
    const remaining=[...ids].sort((a,b)=>a-b);
    const solution=words.map(word=>{
      const index=remaining.findLastIndex(id=>words[id].toLowerCase()===word.toLowerCase());
      return remaining.splice(index,1)[0];
    });
    assert.equal(matches(words,solution),true);
  }
});
