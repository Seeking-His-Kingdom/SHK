import test from "node:test";
import assert from "node:assert/strict";
import { books, sections, scopes, prompts, startChallenge, answer } from "./bookOrder.ts";

for (const mode of Object.keys(prompts)) {
  test(mode + " generates valid questions and scores each first try once", () => {
    for (const source of Object.values(scopes)) {
      if (mode === "Testament Sprint" && source.length !== 66) continue;
      if (mode === "Book Groups" && source.length < 27) continue;
      for (const variant of [false,true]) {
        let r = startChallenge(mode, source, 24, variant);
        for (const [i,q] of r.deck.entries()) {
          const {prompt,choices,correct} = q;
          assert.equal(r.index,i);
          assert.equal(new Set(choices).size,choices.length);
          assert.ok(choices.length >= 2);
          const value = choices[correct[0]];
          const ids = choices.map(v => books.indexOf(v));
          if (mode === "Testament Sprint") assert.equal(value,books.indexOf(prompt)<39?"Old Testament":"New Testament");
          if (mode === "Book Groups") {
            const book = prompt.slice("Which section includes ".length,-1);
            assert.ok(sections.find(s=>s.name===value).books.includes(book));
          }
          if (mode === "Which Comes First?") {
            assert.equal(books.indexOf(value),Math.min(...ids));
            assert.ok(ids.every(n=>source.includes(n)));
            if (variant) assert.ok(Math.abs(ids[0]-ids[1])<=2);
          }
          if (mode === "Spot the Swap") {
            const [a,b]=correct;
            [ids[a],ids[b]]=[ids[b],ids[a]];
            assert.ok(ids.every((n,j)=>source.includes(n) && n===ids[0]+j));
            if (variant) assert.equal(b-a,1);
          }
          if (mode === "Name the Neighbors") {
            const [,direction,name]=prompt.match(/right (after|before) (.*)\?$/);
            assert.equal(books.indexOf(value),books.indexOf(name)+(direction==="after"?1:-1));
            assert.ok(source.includes(books.indexOf(value)));
          }
          if (mode === "Mind the Gap") {
            if (variant) {
              const [a,b]=prompt.slice("How many books are between ".length,-1).split(" and ");
              assert.equal(Number(value), books.indexOf(b)-books.indexOf(a)-1);
            } else {
              const [a,b]=prompt.split("  ·  ?  ·  ");
              assert.equal(books.indexOf(a)+1,books.indexOf(value));
              assert.equal(books.indexOf(b)-1,books.indexOf(value));
            }
          }
          if (i===0) {
            r=answer(r,choices.findIndex((_,n)=>!correct.includes(n)));
            if (correct.length===2) r=answer(r,correct[0]);
            assert.equal(r.retry,true);
          }
          for(const pick of [...correct].reverse()) r=answer(r,pick);
          assert.equal(r.score,i);
        }
        assert.equal(r.index,24);
        assert.equal(answer(r,0),r);
      }
    }
  });
}
