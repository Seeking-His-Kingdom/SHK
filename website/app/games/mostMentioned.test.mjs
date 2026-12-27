import test from "node:test";
import assert from "node:assert/strict";
import {
  entriesFor, guessName, newComparison, compareNames, nextComparison,
  comparisonDone, newLine, placeName,
} from "./mostMentionedRound.ts";

const all = entriesFor("All");
const top = entriesFor(25);
const item = name => all.find(row => row.name === name);

test("verified KJV ranking, including everyone tied at the cutoff", () => {
  assert.deepEqual([25,50,100,"All"].map(n => entriesFor(n).length), [25,50,103,1998]);
  assert.equal(all.reduce((sum,r) => sum+r.mentions,0),17346);
  assert.deepEqual(entriesFor(100).slice(99).map(r => r.rank),[100,100,100,100]);
  assert.equal(item("Lydia").mentions,2);
  assert.equal(item("David").mentions,1064);
  assert.equal(item("Paul").rank,item("Peter").rank);
  assert.equal(new Set(all.map(r => r.name)).size,all.length);
});

test("ranked guesses accept any order, handle misses and duplicates, and stay in the pool", () => {
  const found = new Set();
  assert.equal(guessName(" Tim ", top, found).status, "unknown");
  assert.equal(guessName(" \t ",top,found).status,"empty");
  assert.equal(guessName("Lydia",top,found).status,"outside");
  for (const row of top.slice().reverse()) {
    const result = guessName("  " + row.name.toUpperCase(),top,found);
    assert.equal(result.status,"found");
    assert.equal(result.entry,row);
    found.add(row.name);
    assert.equal(guessName(row.name,top,found).status,"repeat");
  }
  assert.equal(found.size,25);
});

test("all printed answers remain reachable, including keyboard spelling collisions", () => {
  const found = new Set();
  for (const row of all) {
    const guess=guessName(row.name,all,found);
    assert.equal(guess.status,"found");
    assert.equal(guess.entry,row);
    found.add(row.name);
  }
  assert.equal(guessName("Zacchaeus",all,new Set()).entry.name,"Zacchæus");
  assert.equal(guessName("  BEN hadad",all,new Set()).entry.name,"Ben-hadad");
  for(const [one,other] of [["Abiezer","Abi-ezer"],["Alphaeus","Alphæus"],["Rabshakeh","Rab-shakeh"]]) {
    const g=guessName(one,all,new Set([one]));
    assert.equal(g.status,"repeat");
    assert.equal(g.variant.name,other);
    assert.equal(guessName(other,all,new Set([one])).status,"found");
  }
});

test("comparisons exclude ties, lock a choice and chain the challenger even on a miss", () => {
  for(const chain of [false,true]) {
    for(const pool of [top,all]) {
      let q=newComparison(pool,chain,"Endless");
      for(let i=0;i<100;i++) {
        const [a,b]=q.names;
        assert.notEqual(a.mentions,b.mentions);
        assert.equal(nextComparison(q),q);
        const right = a.mentions>b.mentions ? 0 : 1;
        const answered=compareNames(q,i%2 ? 1-right : right);
        assert.equal(compareNames(answered,right),answered);
        assert.equal(comparisonDone(answered),false);
        q=nextComparison(answered);
        if(chain) {
          assert.equal(q.names[0],b);
          assert.notEqual(q.names[1],a);
        } else assert.ok(!q.names.includes(a) && !q.names.includes(b));
      }
      assert.deepEqual([q.attempts,q.correct,q.best],[100,50,1]);
    }
  }
});

test("finite comparisons and one-miss streaks have a final answer", () => {
  for(const limit of [5,10,20,"Streak"]) {
    let q=newComparison(top,true,limit);
    const n=limit==="Streak" ? 4 : limit;
    for(let i=0;i<n;i++) {
      const right=q.names[0].mentions>q.names[1].mentions ? 0 : 1;
      q=compareNames(q,i===n-1 ? 1-right : right);
      assert.equal(comparisonDone(q),i===n-1);
      if(i!==n-1) q=nextComparison(q);
    }
    assert.equal(q.correct,n-1);
    assert.equal(q.best,n-1);
    assert.equal(nextComparison(q),q);
  }
});

test("all gaps within a tie score, wrong gaps reveal the right spot and cost one strike", () => {
  const line=[item("David"),item("Peter"),item("Lydia")];
  const initial={line,deck:[item("Paul")],score:0,lives:3,last:null};
  for(const slot of [0,1,2,3]) {
    const r=placeName(initial,slot);
    const correct=slot===1||slot===2;
    assert.equal(r.last.right,correct);
    assert.equal(r.score,Number(correct));
    assert.equal(r.lives,correct?3:2);
    assert.deepEqual(r.line.map(x=>x.mentions),[1064,162,162,2]);
    assert.equal(placeName(r,slot),r);
  }
  assert.equal(placeName(initial,-1),initial);
  assert.equal(placeName(initial,4),initial);
  const out=placeName({...initial,lives:1,deck:[item("Paul"),item("John")]},3);
  assert.equal(out.lives,0);
  const locked={...out,last:null};
  assert.equal(placeName(locked,1),locked);
});

test("line rounds draw once per spelling, finish cleanly and never reorder the source", () => {
  const snapshot=top.slice();
  let r=newLine(top,3);
  assert.notEqual(r.line[0].mentions,r.line[1].mentions);
  while(r.deck.length) {
    const pos=r.line.filter(e=>e.mentions>r.deck[0].mentions).length;
    r=placeName(r,pos);
    assert.ok(r.last.right);
    r={...r,last:null};
  }
  assert.equal(placeName(r,0),r);
  assert.equal(r.score,23);
  assert.equal(r.lives,3);
  assert.equal(new Set(r.line).size,25);
  assert.deepEqual(top,snapshot);
});
