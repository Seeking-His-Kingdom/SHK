import assert from "node:assert/strict";
import test from "node:test";
import {URL} from "node:url";
import {blank, collections, paintProgress, pictureProgress, pictureTotals} from "./colorBook.ts";
import {paletteFor} from "./colorArt.ts";
import {noah} from "./noahArt.ts";
import {colorAddress,colorLocation} from "./colorAddress.ts";
import {picture} from "./colorCard.ts";

const books=[...collections,noah];

test("the flood cover is Into the Ark and stays fourth in story order",()=>{
  assert.equal(noah.cover,noah.pictures[3]);
  assert.equal(noah.cover.id,"into-the-ark");
});

test("gallery totals match the colors and independent fills of each drawing in both modes",async()=>{
  for(const story of books){
    assert.deepEqual(Object.keys(story.totals).sort(),story.pictures.map(card=>card.id).sort());
    for(const card of story.pictures){
      const scene=await card.load();
      for(const mode of ["free","number"]){
        const {total}=paintProgress(scene,mode,blank(scene));
        const inks=paletteFor(scene);
        const colors=mode==="free" ? inks.length : inks.filter(ink=>scene.pattern.includes(ink)).length;
        assert.deepEqual(pictureTotals(story,card,mode),{colors,spaces:total},
          card.title+" "+mode+" — refresh with node scripts/prepare-color-totals.mjs");
      }
    }
  }
});

test("the gallery shows saved coverage until Done, including early Free Color finishes",()=>{
  assert.equal(pictureProgress().state,"empty");
  assert.equal(pictureProgress({count:0,total:88,finished:false}).fraction,0);
  assert.equal(pictureProgress({count:26,total:88,finished:false}).fraction,26/88);
  assert.equal(pictureProgress({count:88,total:88,finished:false}).state,"started");
  assert.equal(pictureProgress({count:26,total:88,finished:true}).fraction,1);
  assert.equal(pictureProgress({count:88,total:88,finished:true}).state,"finished");
  assert.equal(pictureProgress({count:1,total:0,finished:false}).fraction,0);
});
test("one address per catalog entry, with mode kept in the query",async()=>{
  const paths=new Set();
  for(const story of books){
    assert.ok(story.pictures.includes(story.cover));
    for(const card of [undefined,...story.pictures]){
      const path=colorAddress("number",story,card);
      assert.ok(!paths.has(path) && /^\/games\/bible-in-color\/[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(path));
      paths.add(path);
      for(const mode of ["number","free"]){
        const {pathname,search}=new URL(colorAddress(mode,story,card),"https://example.org");
        assert.equal(pathname,path);
        for(const suffix of ["","/"]){
          const result=colorLocation(books,pathname+suffix,search);
          assert.equal(result.card,card);
          assert.equal(result.story,story);
          assert.equal(result.mode,mode);
          assert.equal(result.missing,false);
        }
      }
      if(card)assert.equal((await card.load()).id,card.id);
    }
  }
});

test("missing paths stay in the closest available gallery, never open a different picture",()=>{
  const home=colorAddress("number");
  for(const extra of ["missing","creation/8","creation/1/extra","eden/%2e%2e"]){
    const result=colorLocation(books,home+"/"+extra,"?mode=unknown");
    assert.equal(result.missing,true);
    assert.equal(result.card,undefined);
    assert.equal(result.mode,"number");
  }
  assert.equal(colorLocation(collections,colorAddress("free",noah),"?mode=free").story,undefined);
});

test("reading a card does not load a drawing, concurrent opens share work and errors can retry",async()=>{
  let calls=0;
  const card=picture({id:"test",title:"Test"},async()=>{
    if(++calls===1)throw Error("offline");
    return {pattern:[]};
  });
  assert.equal(calls,0);
  const request=card.load();
  assert.equal(request,card.load());
  await assert.rejects(request,/offline/);
  assert.equal((await card.load()).id,"test");
  await card.load();
  assert.equal(calls,2);
});
