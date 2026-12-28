import test from "node:test";
import { mapSelection, projectReferences } from "../../scripts/verse-key-maps.mjs";
import assert from "node:assert/strict";
import { dropTile, verseDrop, matches, moveTile, reference, shuffledIds, tokens } from "./versePuzzle.ts";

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

import { translations, selections, address, createDeck, revision, defaultEdition, supportsKeys } from "./verseSelections.ts";
import keys from "../data/key-scripture.v1.json" with {type:"json"};
import { createHash } from "node:crypto";

test("snapshot contains only eligible public fields, unique addresses and a release identity",()=>{
  assert.deepEqual(Object.keys(keys).sort(),["format","references","referencesSha256","releaseTag","sourceDate","target"]);
  assert.equal(keys.format,1);
  assert.equal(keys.releaseTag??keys.target,keys.target);
  assert.match(keys.target,/^v\d+\.\d+\.\d+$/);
  assert.equal(createHash("sha256").update(JSON.stringify(keys.references)).digest("hex"),keys.referencesSha256);
  assert.equal(new Set(keys.references).size,keys.references.length);
  for (const id of keys.references) assert.match(id,/^[A-Z0-9]{3}\.\d+\.\d+(?:-\d+)?$/);
});

test("puzzle counts use the chosen translation, preserve complete ranges and respect every band",()=>{
  for (const edition of Object.keys(translations)) {
    assert.match(revision(edition),/^v1-[a-f0-9]{24}$/);
    for (const source of ["Key Verses","All Verses"]) {
      const all=selections(edition,source,"All");
      if (source==="Key Verses" && !supportsKeys(edition)) {
        assert.equal(all.length,0);
        continue;
      }
      assert.ok(all.length>(source==="Key Verses"?0:5000));
      assert.equal(new Set(all.map(s=>s.id)).size,all.length);
      if (source==="All Verses") assert.ok(all.every(s=>!s.id.includes("-")));
      else assert.ok(all.length<=keys.references.length);
      const groups=[["Easy",3,10],["Medium",11,20],["Hard",21,35]].map(([level,min,max])=>{
        const rows=selections(edition,source,level);
        assert.ok(rows.every(s=>s.count>=min&&s.count<=max));
        return rows;
      });
      assert.deepEqual(new Set(groups.flat().map(s=>s.id)),new Set(all.map(s=>s.id)));
    }
  }
  assert.equal(defaultEdition(null),"kjv");
  assert.equal(defaultEdition("bbe"),"bbe");
  assert.equal(defaultEdition("wlc"),"wlc");
  assert.equal(defaultEdition("toString"),"kjv");
  assert.equal(reference({...address("PSA.23.1-2"),book:"Psalms",text:""},3),"Psalms 23:1–2");
});

test("tile handling strips punctuation without damaging words",()=>{
  assert.deepEqual(tokens("¶ “Behold,” — the LORD’s well-known name!"),["Behold","the","LORD’s","well-known","name"]);
});
test("draw each puzzle once per cycle, avoiding a repeat between cycles",()=>{
  for (const size of [1,2,3,37]) {
    for (const r of [0,.49,.999999]) {
      const pool=Array.from({length:size},(_,i)=>({id:String(i),count:5}));
      const draw=createDeck(pool,()=>r);
      let last;
      for(let pass=0;pass<6;pass++) {
        const round=pool.map(()=>draw().id);
        assert.equal(new Set(round).size,size);
        if (size>1) assert.notEqual(round[0],last);
        last=round.at(-1);
      }
    }
  }
});

test("repeat copies work even in a fully shuffled puzzle with quotes",()=>{
  const words=tokens("¶ Open, my eyes. Open my eyes!");
  const remaining=shuffledIds(words).sort((a,b)=>a-b);
  const solution=words.map(word=>{
    const i=remaining.findLastIndex(id=>words[id].toLowerCase()===word.toLowerCase());
    return remaining.splice(i,1)[0];
  });
  assert.ok(matches(words,solution));
});

test("grouped editions never borrow an unverified address",()=>{
  assert.equal(Object.keys(translations).length,9);
  assert.equal(supportsKeys("wlc"),true);
  assert.equal(supportsKeys("grctr"),true);
  assert.equal(supportsKeys("grclxx"),false);
  assert.equal(supportsKeys("lxx2012"),false);
  for (const id of ["grclxx","lxx2012"]) assert.deepEqual(selections(id,"Key Verses","All"),[]);
  const hebrew=selections("wlc","Key Verses","All").map(item=>item.id);
  assert.ok(hebrew.includes("PSA.55.23"));
  assert.ok(!hebrew.includes("PSA.55.22"));
  assert.ok(hebrew.every(id=>!id.startsWith("JHN.")));
  assert.ok(selections("grctr","Key Verses","All").every(x=>!x.id.startsWith("PSA.")));
});

test("Hebrew pointing and Greek accents are preserved on tiles",()=>{
  assert.deepEqual(tokens("בְּרֵאשִׁ֖ית בָּרָ֣א אֱלֹהִ֑ים׃"),["בְּרֵאשִׁ֖ית","בָּרָ֣א","אֱלֹהִ֑ים"]);
  assert.deepEqual(tokens("Βίβλος γενέσεως Ἰησοῦ."),["Βίβλος","γενέσεως","Ἰησοῦ"]);
});

test("incomplete and disjoint mapped ranges cannot silently become different puzzles",()=>{
  const targets={"PSA.62.1":["PSA.62.2"],"PSA.62.2":["PSA.62.3"]};
  assert.equal(mapSelection("PSA.62.1-2",id=>targets[id]),"PSA.62.2-3");
  assert.equal(mapSelection("PSA.62.1-3",id=>targets[id]),null);
  assert.equal(mapSelection("PSA.62.1",()=>["PSA.62.1","PSA.62.3"]),null);
});

test("unavailable verses exclude their whole selection, including a gap inside a range",()=>{
  const refs=["ACT.8.36","ACT.8.37","ACT.8.38","ACT.8.36-38","ACT.8.36-37","ACT.8.37-38"];
  for (const reason of ["missing-verse","marker-only","note-only"]) {
    const profile={books:["ACT"],anchorToNative:{},unavailable:{[reason]:["ACT.8.37"]}};
    assert.deepEqual(projectReferences(refs,profile),["ACT.8.36","ACT.8.38"]);
    assert.deepEqual(projectReferences(refs,{...profile,unavailable:{}}),refs);
  }
});

test("a shared Hebrew record needs all of its source verses in one selection",()=>{
  const profile={
    unavailable:{"NEH.7.68":{reason:"missing-correspondence"}},
    reviewedMappings:{"ISA.64.1":{targets:["ISA.63.19"]}},
    sharedNativeRecords:{
      "PSA.13.6":["PSA.13.5","PSA.13.6"],
      "ISA.63.19":["ISA.63.19","ISA.64.1"]
    }
  };
  const hebrew={sameAddress:["ISA.63.19"],mapped:{
    "PSA.13.4":["PSA.13.5"],"PSA.13.5":["PSA.13.6"],"PSA.13.6":["PSA.13.6"],
    "NEH.7.69":["NEH.7.68"]
  }};
  const project=(...refs)=>projectReferences(refs,profile,hebrew);
  assert.deepEqual(project("PSA.13.5","PSA.13.6","PSA.13.4-5"),[]);
  assert.deepEqual(project("PSA.13.5-6","PSA.13.4-6"),["PSA.13.6","PSA.13.5-6"]);
  assert.deepEqual(project("ISA.63.19","ISA.64.1"),[]);
  assert.deepEqual(project("NEH.7.68","NEH.7.68-69"),[]);
  assert.deepEqual(project("NEH.7.69"),["NEH.7.68"]);
});

const tray = { left: 0, top: 0, right: 300, bottom: 120 };
const box = (left, top, width = 64, height = 44) =>
  ({ left, top, right: left + width, bottom: top + height });
const wrapped = [box(44, 10), box(116, 10), box(188, 10), box(82, 62), box(154, 62)];

test("dragging targets the nearest word gap, including the margins of each wrapped row", () => {
  const at = (x, y) => verseDrop(tray, wrapped, x, y, false);
  assert.equal(at(-16, -12).gap, 0);
  assert.equal(at(56, 27).gap, 0);
  assert.equal(at(96, 30).gap, 1);
  assert.equal(at(112, 30).gap, 1);
  assert.equal(at(181, 30).gap, 2);
  assert.deepEqual(at(314, 30), { gap: 3, anchor: 2, side: "after" });
  assert.deepEqual(at(3, 79), { gap: 3, anchor: 3, side: "before" });
  assert.equal(at(110, 56).gap, 1);
  assert.equal(at(110, 60).gap, 3);
  assert.equal(at(150, 83).gap, 4);
  assert.equal(at(302, 131).gap, 5);
  assert.equal(at(60, 158), null);
  assert.equal(at(-40, 80), null);
  assert.equal(verseDrop(tray, [], 153, 110, false).gap, 0);
});

test("Hebrew mirrors the gaps and keeps both anchors at a line break", () => {
  const rtl = wrapped.map(tile => ({ ...tile, left: 300 - tile.right, right: 300 - tile.left }));
  for (const y of [5, 32, 57, 59, 82, 120]) {
    for (const x of [-10, 4, 56, 102, 112, 155, 192, 237, 296, 310]) {
      assert.deepEqual(verseDrop(tray, rtl, 300 - x, y, true), verseDrop(tray, wrapped, x, y, false));
    }
  }
});

test("one tall word does not split a flex row into separate targets", () => {
  const tiles = [box(10, 8, 100, 60), box(120, 16, 60, 44), box(70, 74)];
  assert.equal(verseDrop(tray, tiles, 275, 12, false).gap, 2);
  assert.equal(verseDrop(tray, tiles, 12, 84, false).gap, 2);
});

test("dropping a placed word accounts for its original slot without changing arrow movement", () => {
  const line = [3, 2, 1, 0];
  assert.deepEqual(dropTile(line, 4, 1), [3, 4, 2, 1, 0]);
  assert.deepEqual(dropTile(line, 3, 3), [2, 1, 3, 0]);
  assert.deepEqual(dropTile(line, 1, 0), [1, 3, 2, 0]);
  assert.deepEqual(dropTile(line, 2, 4), [3, 1, 0, 2]);
  assert.deepEqual(dropTile(line, 2, 1), line);
  assert.deepEqual(dropTile(line, 2, 2), line);
  assert.deepEqual(moveTile(line, 2, 2), [3, 1, 2, 0]);
  assert.deepEqual(line, [3, 2, 1, 0]);
});
