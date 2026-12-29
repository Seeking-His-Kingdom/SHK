import { Buffer } from "node:buffer";
import { inflateSync } from "node:zlib";
import assert from "node:assert/strict";
import test from "node:test";
import { collections } from "./colorBook.ts";
import { fileStem, lineStyle, templatePdf, whitePaper } from "./colorExport.ts";

const pictures=collections.flatMap(story=>story.pictures);
const vector=pictures.filter(scene=>!scene.engraving);

test("picture and template filenames are distinct across all collections",()=>{
  const names=new Set();
  for(const scene of pictures) for(const template of [true,false]) {
    const name=fileStem(scene.title,template);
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
