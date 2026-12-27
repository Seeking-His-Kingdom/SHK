import assert from "node:assert/strict";
import test from "node:test";
import { fixtures } from "./triviaFixtures.ts";
import { correct, dailySet, findChoices, localDay, select } from "./triviaRound.ts";

test("only test data with stable unique keys and valid answers",()=>{
  assert.equal(new Set(fixtures.map(q=>q.id)).size, fixtures.length);
  for(const item of fixtures){
    assert.equal(item.review,"test");
    assert.equal(new Set(item.choices.map(c=>c.id)).size,item.choices.length);
    assert.ok(item.answers.every(id=>item.choices.some(c=>c.id===id)));
    assert.ok(correct({...item,choices:[...item.choices].reverse()},item.answers));
    assert.ok(!correct(item,[]));
    assert.ok(!correct(item,["invalid"]));
  }
});
test("five distinct samples replay by local day and rotate across the full pool",()=>{
  const day=localDay(new Date(2026,11,25,1));
  assert.equal(localDay(new Date(2026,11,25,23)),day);
  assert.equal(localDay(new Date(2026,11,26,0)),day+1);
  for(let i=day;i<day+30;i++){
    const items=dailySet(fixtures,i);
    assert.equal(items.length,5);
    assert.equal(new Set(items.map(q=>q.id)).size,5);
    assert.equal(new Set([...items,...dailySet(fixtures,i+1)].map(q=>q.id)).size,fixtures.length);
    assert.deepEqual(items,dailySet(fixtures,i));
    assert.notDeepEqual(items,dailySet(fixtures,i+1));
  }
});
test("multiple selection grades the full set in either order and permits deselection",()=>{
  const item=fixtures.find(q=>q.format==="Select multiple");
  const [a,b]=item.answers;
  assert.ok(correct(item,[b,a]));
  assert.ok(!correct(item,[a,a]));
  assert.ok(!correct(item,[a]));
  assert.deepEqual(select([a],b,1),[b]);
  assert.deepEqual(select([a,b],"extra",2),[a,b]);
  assert.deepEqual(select([a,b],a,2),[b]);
});
test("search recognizes aliases and typos but grades by selected identity",()=>{
  const item=fixtures.find(q=>q.format==="Search");
  const results=findChoices(item.choices,"Josehp");
  assert.equal(results.length,2);
  assert.ok(correct(item,[results[0].id]));
  assert.ok(!correct(item,[results[1].id]));
  assert.equal(findChoices(item.choices,"saul tarsus")[0].label,"Paul");
  assert.equal(findChoices(item.choices,"Joseph Mary").length,1);
  assert.equal(findChoices(item.choices,"xxxxxx").length,0);
});
