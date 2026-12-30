import { Buffer } from "node:buffer";
import { gunzipSync, inflateSync } from "node:zlib";
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { URL } from "node:url";
import sharp from "sharp";
import { collections, noah, blank, color, undo } from "./colorFixtures.mjs";
import { completedPicture, pictureOutput, fileStem, lineStyle, templatePdf, whitePaper } from "./colorExport.ts";
import { decodeAreas, printPlate } from "./engraving.ts";

const pictures=[...collections,noah].flatMap(story=>story.pictures);
const vector=pictures.filter(scene=>!scene.engraving);

test("current, completed and blank filenames are distinct across all collections",()=>{
  const names=new Set();
  for(const scene of pictures) for(const choice of ["current","template","completed"]) {
    const name=fileStem(scene.title,choice);
    if(choice!=="current")assert.ok(name.endsWith("-"+choice));
    assert.match(name,/^bible-in-color-[a-z0-9-]+$/);
    assert.equal(names.has(name),false);
    names.add(name);
  }
});

test("blank vector sheets leave every space white and keep detail colors neutral",()=>{
  for(const scene of vector) {
    let spaces=0;
    for(const layer of scene.layers) {
      const style=lineStyle(layer,!!scene.paper);
      if(layer.area!==undefined) {
        spaces++;
        assert.equal(style.fill,"#fff");
        assert.ok(style.strokeWidth>0);
      }
      for(const ink of [style.fill,style.stroke]) {
        if(ink==="none")continue;
        assert.match(ink,/^#([0-9a-f])\1\1$|^#([0-9a-f]{2})\2\2([0-9a-f]{2})?$/);
      }
    }
    assert.equal(spaces,scene.pattern.length);
  }
});

test("engraving templates neutralize the paper without removing ink",()=>{
  const sample=Uint8ClampedArray.of(255,252,243,255, 87,85,83,255, 0,0,0,255);
  whitePaper(sample);
  assert.deepEqual([...sample],[255,255,255,255, 87,87,87,255, 0,0,0,255]);
});

test("single-page template PDF has exact object offsets and lossless grayscale pixels",async()=>{
  const sample=Uint8ClampedArray.of(0,0,0,255,125,125,125,255,255,255,255,255,65,65,65,255);
  const copy=sample.slice();
  const file=await templatePdf(sample,2);
  assert.deepEqual(sample,copy);
  assert.equal(file.type,"application/pdf");
  const data=Buffer.from(await file.arrayBuffer());
  const pdf=data.toString("latin1");
  assert.ok(pdf.startsWith("%PDF-1.4"));
  const xref=Number(pdf.match(/startxref\n(\d+)\n%%EOF/)[1]);
  const offsets=pdf.slice(xref).split("\n");
  assert.deepEqual(offsets.slice(0,2),["xref","0 6"]);
  for(let i=1;i<6;i++)assert.ok(pdf.startsWith(i+" 0 obj",Number(offsets[i+2].slice(0,10))));
  assert.ok(pdf.includes("/Count 1"));
  assert.ok(pdf.includes("/Width 2 /Height 2 /ColorSpace /DeviceGray"));
  const match=pdf.match(/\/FlateDecode \/Length (\d+) >>\nstream\n/);
  const start=match.index+match[0].length;
  assert.deepEqual([...inflateSync(data.subarray(start,start+Number(match[1])))],[0,125,255,65]);
  await assert.rejects(templatePdf(sample,3));
});

test("every picture has one drawing source and three independent exports in both modes",()=>{
  for(const scene of pictures){
    assert.notEqual(!!scene.layers,!!scene.engraving);
    if(scene.markers)assert.equal(scene.markers.scales.length,scene.pattern.length);
    if(scene.engraving?.freeAreas)assert.deepEqual(scene.engraving.freeAreas.flat().sort((a,b)=>a-b),scene.pattern.map((_,i)=>i));
    for(const numbered of [true,false]){
      const empty=blank(scene).colors;
      const partial=empty.slice();
      partial[0]=numbered ? scene.pattern[0] : "rose";
      for(const colors of [empty,partial,scene.pattern.slice()]){
        const saved=colors.slice();
        assert.deepEqual(pictureOutput(scene,"current",colors,numbered),{colors:saved,numbered,outline:false});
        assert.deepEqual(pictureOutput(scene,"template",colors,numbered),{colors:empty,numbered:true,outline:true});
        assert.deepEqual(pictureOutput(scene,"completed",colors,numbered),completedPicture(scene));
        assert.deepEqual(colors,saved);
      }
    }
  }
});

test("full exports match a clean render without replacing live highlights, paint or undo",async()=>{
  for(const scene of pictures.filter(s=>s.engraving)){
    const {engraving:print,pattern}=scene;
    const file=readFileSync(new URL(print.map));
    const map=decodeAreas(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),print.width,pattern.length,!!print.glass);
    const texture=print.glass ? gunzipSync(readFileSync(new URL(print.glass.texture))) : undefined;
    const original=texture ? new Uint8ClampedArray() :
      new Uint8ClampedArray(await sharp(readFileSync(new URL(print.original))).ensureAlpha().raw().toBuffer());
    const render=printPlate(original,map,print,pattern,texture);
    const clean=printPlate(original,map,print,pattern,texture);
    const live=new Uint8ClampedArray(map.length*4),snapshot=new Uint8ClampedArray(live.length),expected=new Uint8ClampedArray(live.length);
    for(const mode of ["free","number"]){
      const numbered=mode==="number";
      const start={drawing:blank(scene),undo:[]};
      const ink=numbered ? pattern[0] : print.inks.find(c=>c!==pattern[0]);
      const page=color(start,scene,mode,0,ink);
      const {colors}=page.drawing;
      const selected=numbered ? pattern[1] : null;
      render(live,colors,selected,numbered);
      const before=Buffer.from(live);
      assert.throws(()=>render.snapshot(live,colors,numbered),/own buffer/);
      for(const choice of ["current","template","completed"]){
        const output=pictureOutput(scene,choice,colors,numbered);
        snapshot.fill(99);
        render.snapshot(snapshot,output.colors,output.numbered);
        clean(expected,choice==="template" ? start.drawing.colors : choice==="completed" ? pattern : colors,
          null,choice!=="current" || numbered);
        assert.ok(Buffer.from(snapshot.buffer).equals(Buffer.from(expected.buffer)),scene.title+" "+choice);
        assert.equal(render(live,colors,selected,numbered),undefined);
        assert.ok(before.equals(Buffer.from(live.buffer)));
      }
      const next=color(page,scene,mode,1,numbered ? pattern[1] : pattern[0]);
      assert.ok(render(live,next.drawing.colors,selected,numbered));
      render(live,undo(next).drawing.colors,selected,numbered);
      assert.ok(before.equals(Buffer.from(live.buffer)));
    }
  }
});
