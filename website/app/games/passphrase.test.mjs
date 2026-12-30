import assert from "node:assert/strict";
import test from "node:test";
import { categories, createSubjectPools } from "./gameSubjects.ts";
import { advance, startMatch } from "./passphrase.ts";

const begin = (shared=true,target=5) => startMatch({shared,seconds:10,target},["Paul","Ruth","Lydia"]);
const eligibleSubjects = createSubjectPools().bind(null, "passphrase");

test("shared countdown covers handoff and credits the team that passed before expiry",()=>{
  const start = advance(begin(),"reveal",500);
  const passed = advance(start,"correct",10499);
  assert.equal(passed.team,"B");
  assert.equal(passed.deadline,10500);
  const expired = advance(passed,"reveal",10500);
  assert.equal(expired.stage,"point");
  assert.deepEqual(expired.scores,{A:1,B:0});
  assert.equal(advance(expired,"tick",15000),expired);
  const next = advance(expired,"next",16000);
  assert.equal(next.team,"B");
  assert.equal(next.round,2);
  assert.equal(next.deadline,null);
});
test("expiry takes priority over any last-second tap, with no automatic new prompt",()=>{
  for(const action of ["tick","correct","skip"]){
    const start=advance(begin(true,1),"reveal",0);
    const expired=advance(start,action,10000);
    assert.equal(expired.stage,"won");
    assert.deepEqual(expired.scores,{A:0,B:1});
    assert.equal(expired.index,0);
    assert.equal(advance(expired,"next",25000),expired);
  }
});
test("individual clock waits for the next reveal, even after a long handoff",()=>{
  const first=advance(begin(false),"reveal",100);
  const handoff=advance(first,"correct",5100);
  assert.equal(handoff.deadline,null);
  assert.equal(advance(handoff,"tick",70000),handoff);
  const second=advance(handoff,"reveal",80000);
  assert.equal(second.deadline,90000);
  assert.equal(second.team,"B");
  assert.equal(second.index,1);
  assert.deepEqual(advance(second,"tick",99999).scores,{A:1,B:0});
});
test("unlimited skips keep the active player and the original deadline in both modes",()=>{
  for(const shared of [true,false]){
    let game=advance(begin(shared),"reveal",0);
    for(let i=1;i<=40;i++){
      game=advance(game,"skip",i*200);
      assert.equal(game.index,i%3);
      assert.equal(game.deadline,10000);
      assert.equal(game.team,"A");
      assert.deepEqual(game.scores,{A:0,B:0});
    }
    assert.equal(game.seconds,2);
  }
});
test("pause freezes the exact time, subject and scores through an end confirmation",()=>{
  for(const shared of [true,false]){
    const clue=advance(begin(shared),"reveal",100);
    const paused=advance(clue,"pause",2555);
    assert.equal(advance(paused,"tick",20000),paused);
    assert.equal(advance(paused,"skip",20000),paused);
    const cancel=advance(advance(paused,"end",22000),"cancel",25000);
    assert.deepEqual(cancel,paused);
    const resumed=advance(cancel,"resume",30000);
    assert.equal(resumed.deadline,37545);
    assert.equal(resumed.index,clue.index);
    assert.equal(resumed.stage,"clue");
    assert.deepEqual(advance(resumed,"tick",37545).scores,{A:0,B:1});
    assert.equal(advance(clue,"pause",10100).stage,"point");
  }
});
test("cancel restores shared handoff time and leaves an individual handoff untimed",()=>{
  for(const shared of [true,false]){
    const pass=advance(advance(begin(shared),"reveal",0),"correct",3000);
    const resumed=advance(advance(pass,"end",4000),"cancel",9000);
    assert.equal(resumed.stage,"handoff");
    assert.equal(resumed.deadline,shared?15000:null);
    assert.equal(resumed.team,"B");
  }
});

test("a full pass through the prompts keeps namesakes distinct and aliases out", () => {
  const deck = eligibleSubjects(categories).map(subject => subject.name);
  assert.equal(deck.length, 94);
  assert.ok(deck.includes("Ruth") && deck.includes("Book of Ruth"));
  assert.ok(!deck.includes("Cephas"));
  assert.deepEqual(deck.filter(name => name.startsWith("Joseph")), ["Joseph (son of Jacob)", "Joseph (husband of Mary)"]);
  let game = advance(startMatch({shared: true, seconds: 30, target: 5}, deck), "reveal", 0);
  const seen = new Set();
  for (let i = 1; i <= deck.length; i++) {
    seen.add(game.deck[game.index]);
    game = advance(game, "skip", i * 100);
  }
  assert.equal(seen.size, deck.length);
  assert.equal(game.index, 0);
  assert.equal(game.deadline, 30000);
});
