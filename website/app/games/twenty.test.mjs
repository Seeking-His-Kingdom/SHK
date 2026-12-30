import test from "node:test";
import assert from "node:assert/strict";
import { drawSubject, score, turn, totals } from "./twenty.ts";
import {books} from "./bookOrder.ts";

import { categories, createSubjectPools, searchSubjects } from "./gameSubjects.ts";
import { parseCitation } from "../shared/scripture/citation.ts";

const eligibleSubjects = createSubjectPools().bind(null, "twenty");

test("every playtest identity has a unique key and the original books stay optional", () => {
  const all = eligibleSubjects(categories);
  assert.equal(all.length,94);
  assert.equal(new Set(all.map(s=>s.id)).size,all.length);
  assert.deepEqual(eligibleSubjects(["Bible books"]).map(s=>s.name),books.map(name=>"Book of "+name));
  assert.deepEqual(eligibleSubjects([]),[]);
  for (const subject of all) {
    if (subject.category === "Bible books") assert.equal(subject.reference,undefined);
    else assert.ok(parseCitation(subject.reference,"KJV"),subject.id);
  }
});

test("search shows separate identities for aliases, namesakes and book titles", () => {
  const find = (query,allowed = categories) => searchSubjects(eligibleSubjects(allowed),query).map(s=>s.name);
  assert.deepEqual(find(" Saul "),["Paul","Saul (king of Israel)"]);
  assert.deepEqual(find("Joseph"),["Joseph (son of Jacob)","Joseph (husband of Mary)"]);
  assert.deepEqual(find("Joseph (husband"),["Joseph (husband of Mary)"]);
  assert.deepEqual(find("Mary"),["Mary (mother of Jesus)","Mary Magdalene"]);
  assert.deepEqual(find("Ruth"),["Ruth","Book of Ruth"]);
  assert.deepEqual(find("Ruth",["Bible books"]),["Book of Ruth"]);
  assert.deepEqual(find("Ruth",["Places"]),[]);
  assert.deepEqual(find("CEPHAS"),["Peter"]);
  assert.deepEqual(find("the nativity"),["The birth of Jesus"]);
  assert.deepEqual(find("1 Cor."),["Book of 1 Corinthians"]);
  assert.deepEqual(find("nobody here"),[]);
});

test("all category combinations select exactly their allowed identities without extra alias draws", () => {
  for (let mask=0;mask<2**categories.length;mask++) {
    const allowed=categories.filter((_,i)=>mask & (1<<i));
    const pool=eligibleSubjects(allowed);
    assert.deepEqual(pool,eligibleSubjects(categories).filter(s=>allowed.includes(s.category)));
    assert.deepEqual(searchSubjects(pool,""),pool);
    if (!mask) assert.equal(drawSubject(pool),undefined);
    for (const [i,item] of pool.entries()) assert.equal(drawSubject(pool,()=>(i+.5)/pool.length),item);
  }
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

test("reveals use the selected passage for each identity, even with multiple references", () => {
  const subjects = eligibleSubjects(categories);
  const ref = id => subjects.find(subject => subject.id === id).reference;
  assert.equal(ref("shk-event-0002"), "1 Samuel 17:40–50");
  assert.equal(ref("shk-person-0003"), "Genesis 30:22–25");
  assert.equal(ref("shk-person-0004"), "Matthew 1:16");
});
