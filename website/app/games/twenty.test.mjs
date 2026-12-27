import test from "node:test";
import assert from "node:assert/strict";
import { catalog, score, turn, totals } from "./twenty.ts";
import {books} from "./bookOrder.ts";

test("use only agreed categories and keep book titles separate",()=>{
  assert.equal(catalog(["People"],books).length,20);
  assert.equal(catalog(["Bible books"],books).length,66);
  assert.equal(catalog(["People","Bible books"],books).filter(s=>s.name==="Ruth").length,2);
  assert.equal(catalog([],books).length,0);
});
test("each answerer rotates once and only the other team guesses",()=>{
  for(let i=0;i<24;i++){
    assert.equal(turn(true,i).answerer,"Team "+(i%2?"B":"A")+" · Player "+(Math.floor(i/2)+1));
    assert.equal(turn(true,i).guessing,i%2?"Team A":"Team B");
    assert.equal(turn(false,i).answerer,"Player "+(i+1));
  }
});
test("count guesses, cap misses and credit the lower guessing total",()=>{
  for(let n=1;n<=20;n++) assert.equal(score(n,true),n);
  assert.equal(score(20,false),20);
  assert.throws(()=>score(21,true));
  assert.throws(()=>score(0,true));
  assert.deepEqual(totals([5,2,20,12]),{a:14,b:25,result:"Team A wins!"});
  assert.equal(totals([1,2]).result,"Team B wins!");
  assert.equal(totals([20,20]).result,"Tie game");
});
