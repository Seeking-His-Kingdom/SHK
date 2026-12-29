import { Buffer } from "node:buffer";
import sharp from "sharp";
import { URL } from "node:url";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import test from "node:test";
import { farmer } from "./farmerArt.ts";
import { margin, paletteFor, side, swatch } from "./colorArt.ts";
import { collections, blank, color, focus, nextInk, pageKey, paintProgress, progress, restore, swatchText, undo } from "./colorBook.ts";
import { decodeAreas, hitArea, printPlate } from "./engraving.ts";
import { parseCitation } from "../shared/scripture/citation.ts";

import { shepherd } from "./shepherdArt.ts";

const story=collections.find(c=>c.id==="cain-and-abel");
const [,,offerings,warning,field,brother,nod]=story.pictures;
for(const [scene,count,hash] of [
  [farmer,321,"c511e95a433b947b2ec87425187188056e18842792ca8bc107b67513ebe37a93"],
  [shepherd,314,"60b9ba364cb06a7b4c2d2c3438b96fbaf4b83bc19cd944aa62256b7c5568ac4e"],
  [offerings,202,"3ea9da4b69008c63c0aaabc71e57bf286ef4caff50286627d2685adcf75b1e00"],
  [warning,161,"c0ec6250f83bd9d19b4f8cdff8fbb1d82039ae043d1007fe0566dfd0b1818c7e"],
  [field,162,"1fc95265fe80caca85659bc0a0df27c1c6e5c95a674a3921d3000cb4801246f4"],
  [brother,143,"005e97b94cb30d8ad67ff9f0b1300732daf487f911fbe2464d56253f51ccb750"],
  [nod,161,"526d164c3a788d2d80ef25c0d8bf4451d658fc8be799a155286a606ad6b6b87d"],
]){
  const print=scene.engraving;
  const {width}=print;
  const file=readFileSync(new URL(print.map));
  const map=decodeAreas(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),width,scene.pattern.length);
  const area=(x,y)=>hitArea(map,width,(x+margin)/side,(y+margin)/side);

  test(scene.title+" uses the approved source and every number reaches a distinct, connected area",()=>{
    assert.equal(createHash("sha256").update(readFileSync(new URL(print.original))).digest("hex"),
      hash);
    const card=readFileSync(new URL(print.thumbnail));
    assert.equal(card.toString("ascii",8,12),"WEBP");
    assert.ok(card.length<350000);
    assert.ok(parseCitation(scene.reference,"KJV"));
    assert.equal(scene.labels.length,count);
    assert.equal(scene.pattern.length,count);
    assert.equal(area(-margin-1,0),-1);
    assert.equal(area(1,side-margin),-1);
    // Flood from the displayed number. A missed pixel is a disconnected island.
    const visited=new Uint8Array(map.length);
    const queue=new Uint32Array(map.length);
    for(const [i,[x,y]] of scene.labels.entries()){
      assert.equal(area(x,y),i);
      for(const [u,v] of scene.labels.slice(0,i))assert.ok(Math.hypot(x-u,y-v)>=19);
      const view=focus(x,y,6);
      for(const [a,b] of [[x,view.x],[y,view.y]])assert.ok(a-b>=10 && a-b<=side/6-10);
      let size=0;
      function add(index){
        if(!visited[index] && map[index]===i){
          visited[index]=1;
          queue[size++]=index;
        }
      }
      add(Math.floor((y+margin)*width/side)*width+Math.floor((x+margin)*width/side));
      for(let n=0;n<size;n++){
        const index=queue[n];
        if(index%width)add(index-1);
        if((index+1)%width)add(index+1);
        if(index>=width)add(index-width);
        if(index+width<map.length)add(index+width);
      }
      assert.ok(size>300,"Small area "+i);
    }
    assert.ok(!visited.includes(0));
    assert.throws(()=>decodeAreas(new ArrayBuffer(0),width,count));
  });

  test(scene.title+" / Every swatch is reachable with Find and numbered saves resume",()=>{
    const inks=paletteFor(scene);
    if(scene===farmer || scene===shepherd) assert.equal(inks.length,24);
    assert.deepEqual(new Set(scene.pattern),new Set(inks));
    let page={drawing:blank(scene),undo:[]}, ink=inks[0];
    for(let n=0;n<count;n++){
      ink=nextInk(scene,page.drawing,ink);
      const i=scene.pattern.findIndex((c,j)=>c===ink&&!page.drawing.colors[j]);
      const hit=area(...scene.labels[i]);
      const wrong=inks.find(c=>c!==ink);
      assert.equal(color(page,scene,"number",hit,wrong),page);
      page=color(page,scene,"number",hit,ink);
      if(n===131)page={drawing:restore(scene,"number",JSON.stringify(page.drawing)),undo:[]};
      assert.equal(page.drawing.finished,n===count-1);
    }
    assert.deepEqual(page.drawing.colors,scene.pattern);
    assert.equal(restore(scene,"number",JSON.stringify(page.drawing)).finished,true);
    for (const ink of inks) {
      const hex=swatch(scene,ink).hex;
      const [r,g,b]=hex.slice(1).match(/../g).map(pair=>parseInt(pair,16)/255)
        .map(x=>x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
      const y=.2126*r+.7152*g+.0722*b;
      assert.ok((swatchText(hex)==="#ffffff"?1.05/(y+.05):(y+.05)/.05)>=4.5);
    }
  });

  if(scene===farmer || scene===shepherd) test(scene.title+" / Free Color repaints and erases under the ink, while matching areas reveal source pixels",()=>{
    const start={drawing:blank(scene),undo:[]};
    const red=color(start,scene,"free",0,"coral");
    const blue=color(red,scene,"free",0,"sapphire");
    assert.deepEqual(restore(scene,"free",JSON.stringify(blue.drawing)),blue.drawing);
    assert.equal(restore(scene,"number",JSON.stringify(blue.drawing)).colors[0],null);
    assert.deepEqual(undo(blue),red);
    assert.deepEqual(color(blue,scene,"free",0,null).drawing,start.drawing);
    const input=Uint8ClampedArray.of(167,223,245,255,0,0,0,255,252,200,97,255);
    const output=input.slice();
    const draw=printPlate(input,Uint16Array.of(0,0,1),print,scene.pattern);
    draw(output,blue.drawing.colors);
    assert.deepEqual([...output.slice(0,3)],[65,107,248]);
    assert.deepEqual(output.slice(4,8),input.slice(4,8));
    assert.notDeepEqual(output.slice(8),input.slice(8));
    draw(output,scene.pattern,null,false);
    assert.deepEqual([...output.slice(0,3)],[151,216,252]);
    draw(output,scene.pattern);
    assert.deepEqual(output,input);
  });
}

test("The Farmer redraw keeps the arm, cloak, sash, grain and flowers on their own sides of the ink",()=>{
  const print=farmer.engraving,file=readFileSync(new URL(print.map));
  const map=decodeAreas(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),print.width,farmer.pattern.length);
  const at=([x,y])=>map[y*print.width+x];
  // Sample the original trouble spots and the three distant sheep.
  const samples={
    peach:[[454,182],[486,158],[348,151],[333,249],[142,597],[158,757],[194,854],[250,974],[309,1061],[375,1116],[329,1131],[680,410],[611,445],[651,476],[594,602],[580,670],[524,678]],
    blue:[[47,404],[40,590],[25,757],[91,992]],
    coral:[[217,739],[289,744],[351,776],[428,716],[493,742],[434,895],[478,925],[523,888],[437,1029]],
    linen:[[174,443],[289,489],[379,457],[464,552],[258,835],[357,867],[222,1033],[196,1062],[397,1098]],
    amber:[[609,383],[632,342],[704,351],[666,377],[743,335],[897,718],[1002,877],[506,995]],
    wool:[[973,394],[1075,422],[1192,409],[1087,1069]],
    rose:[[110,1158],[812,1093],[1093,940]],
    sapphire:[[887,1004],[1001,1058]],
    umber:[[350,72],[476,83],[383,224],[421,289]],
    gold:[[538,627],[547,516]],
    clay:[[1087,1093]],
    meadow:[[985,425],[1082,450],[1175,437],[884,1048]],
    haze:[[50,215],[646,223]],
    aqua:[[34,167],[922,251]],
  };
  for(const [ink,points] of Object.entries(samples)){
    for(const point of points)assert.equal(farmer.pattern[at(point)],ink,ink+" at "+point);
  }
  const page={drawing:blank(farmer),undo:[]};
  const pairs=[
    [[158,757],[47,404]], [[194,854],[217,739]], [[333,249],[383,224]],
    [[454,182],[476,83]], [[309,1061],[222,1033]], [[375,1116],[506,995]],
    [[611,445],[631,394]], [[594,602],[538,627]], [[651,476],[666,377]],
    [[351,776],[357,867]], [[217,739],[351,776]], [[609,383],[704,351]],
    [[973,394],[985,425]], [[1075,422],[1082,450]], [[1192,409],[1175,437]],
    [[973,394],[1075,422]], [[646,223],[633,173]], [[887,1004],[884,1048]],
    [[1050,1106],[1033,1090]], [[1087,1093],[1087,1069]], [[812,1093],[758,1143]],
  ];
  for(const [inside,outside] of pairs){
    const result=color(page,farmer,"free",at(inside),"pine");
    assert.equal(result.drawing.colors[at(inside)],"pine");
    assert.equal(result.drawing.colors[at(outside)],null,inside+" bled into "+outside);
  }
  const hand=color(page,farmer,"free",at([375,1116]),"rose");
  assert.equal(hand.drawing.colors[at([142,597])],"rose");
  assert.equal(restore(farmer,"free",JSON.stringify({colors:Array(300).fill("rose"),finished:true})).finished,false);
});

test("A Shepherd tap stays within its material, including the narrow sash ends and the hand on the lamb",()=>{
  const print=shepherd.engraving, file=readFileSync(new URL(print.map));
  const map=decodeAreas(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),print.width,shepherd.pattern.length);
  const at=(x,y)=>map[y*print.width+x];

  // Sample the interior on both sides of difficult joins, away from labels.
  const checks={
    peach:[[426,500],[506,444],[549,465],[657,606],[1153,438],[1199,594]],
    wool:[[491,510],[547,485],[592,511],[564,552]],
    teal:[[721,489],[928,638],[1067,776],[892,871],[1096,967]],
    blue:[[917,689],[904,721],[979,700],[1042,717],[964,876],[1016,871],[996,993],[1039,1012]],
    rust:[[1081,464],[1154,696],[1215,771]],
    clay:[[1109,82],[1154,291],[1120,535],[1092,783]],
    gold:[[1020,446],[954,582]],
  };
  for(const [ink,points] of Object.entries(checks)){
    for(const [x,y] of points)assert.equal(shepherd.pattern[at(x,y)],ink,ink+" at "+[x,y]);
  }
  const folds=checks.blue.map(([x,y])=>at(x,y));
  assert.ok(new Set(folds).size>=6);
  assert.equal(at(1109,82),at(1154,291));
  assert.notEqual(at(1154,291),at(1120,535));
});

test("Cain and Abel keeps the early saves and offers seven pictures in Bible order",()=>{
  assert.equal(story.pictures.length,7);
  assert.equal(story.cover,offerings);
  assert.deepEqual(story.pictures.map(p=>p.reference),["1–2","2","3–5","6–7","8","8–12","13–16"].map(r=>"Genesis 4:"+r));
  const keys=collections.flatMap(book=>book.pictures.flatMap(scene=>["number","free"].map(mode=>pageKey(book,scene,mode))));
  assert.equal(new Set(keys).size,46);
  const saved={
    "shk.bible-in-color.v1.cain-and-abel.the-farmer-v2.number":{finished:true,colors:farmer.pattern},
    "shk.bible-in-color.v1.cain-and-abel.the-shepherd.free":{finished:false,colors:shepherd.pattern}
  };
  assert.deepEqual(progress(story,saved,"number"),["finished",...Array(6).fill("empty")]);
  assert.deepEqual(progress(story,saved,"free"),["empty","started",...Array(5).fill("empty")]);
});

test("The Shepherd separates sky, hill, grain and the openings beside petals in Free Color",()=>{
  const print=shepherd.engraving, file=readFileSync(new URL(print.map));
  const map=decodeAreas(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),print.width,shepherd.pattern.length);
  const at=(x,y)=>map[y*print.width+x];
  // [paint here, leave here untouched]. Both sides are inside the artwork,
  // including a few openings enclosed by ink at the bottom of a petal.
  const pairs=[
    [[41,279],[40,240]], [[98,283],[123,250]], [[98,283],[161,242]],
    [[351,272],[351,245]], [[975,249],[975,220]], [[554,267],[577,306]],
    [[111,477],[86,499]], [[147,520],[131,539]], [[34,500],[32,484]],
    [[100,1050],[163,1053]], [[100,1050],[100,1090]], [[447,1138],[441,1121]],
    [[1025,1141],[1072,1125]], [[1112,1094],[1122,1056]], [[1147,891],[1149,825]],
    [[319,1048],[358,1056]], [[396,1052],[358,1056]],
  ];
  for(const [inside,outside] of pairs){
    const p=color({drawing:blank(shepherd),undo:[]},shepherd,"free",at(...inside),"rose");
    assert.equal(p.drawing.colors[at(...inside)],"rose");
    assert.equal(p.drawing.colors[at(...outside)],null,inside+" bled into "+outside);
  }
});

for(const [picture,total] of [[farmer,174],[shepherd,195],[offerings,159],[warning,126],[field,130],[brother,99],[nod,117]]){
test(picture.title+" keeps each Free Color surface connected through repaint, erase and undo",()=>{
  const print=picture.engraving, file=readFileSync(new URL(print.map));
  const map=decodeAreas(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),print.width,picture.pattern.length);
  // Each surface must be a connected set of touching numbered regions.
  const neighbors=picture.pattern.map(()=>new Set());
  for(let j=0;j<map.length;j++){
    if(j%print.width && map[j]!==map[j-1])link(map[j],map[j-1]);
    if(j>=print.width && map[j]!==map[j-print.width])link(map[j],map[j-print.width]);
  }
  function link(a,b){neighbors[a].add(b);neighbors[b].add(a);}
  assert.deepEqual(print.freeAreas.flat().sort((a,b)=>a-b),picture.pattern.map((_,i)=>i));
  for(const group of print.freeAreas){
    const seen=new Set([group[0]]);
    for(const id of seen){
      assert.equal(picture.pattern[id],picture.pattern[group[0]]);
      for(const n of neighbors[id])if(group.includes(n))seen.add(n);
    }
    assert.equal(seen.size,group.length,"Disconnected surface "+group);
    const start={drawing:blank(picture),undo:[]};
    const painted=color(start,picture,"free",group.at(-1),"leaf");
    assert.deepEqual(paintProgress(picture,"free",painted.drawing),{count:1,total});
    const alternate=print.inks.find(ink=>ink!=="leaf");
    const changed=color(painted,picture,"free",group[0],alternate);
    for(const id of group)assert.equal(changed.drawing.colors[id],alternate);
    assert.deepEqual(undo(changed),painted);
    assert.deepEqual(color(changed,picture,"free",group[0],null).drawing,start.drawing);
  }
});

}

test("Earlier 300-slot drawings keep their colors, including completed pages",()=>{
  const before=shepherd.pattern.slice(0,300);
  const numbered=restore(shepherd,"number",JSON.stringify({colors:before,finished:true}));
  assert.equal(numbered.finished,true);
  assert.deepEqual(numbered.colors,shepherd.pattern);
  const old=Array(300).fill(null);
  old[10]="coral";
  old[115]="aqua";
  const free=restore(shepherd,"free",JSON.stringify({colors:old,finished:false}));
  assert.deepEqual(free.colors.slice(0,300),old);
  assert.equal(free.colors[300],null,"hill color cannot spill into a new sky gap");
  assert.equal(free.finished,false);
  assert.equal(restore(shepherd,"free",JSON.stringify({colors:old,finished:true})).finished,true);
  assert.deepEqual(restore(shepherd,"number",JSON.stringify({colors:old})),blank(shepherd));
});

test("Custom pigment keeps highlights, midtones and black ink distinct",()=>{
  const pixels=Uint8ClampedArray.of(0,0,0,255, 255,107,60,255, 255,132,71,255, 255,140,84,255, 255,242,223,255);
  const out=pixels.slice();
  const render=printPlate(pixels,new Uint16Array(5),shepherd.engraving,shepherd.pattern);
  render(out,Array(shepherd.pattern.length).fill("blue"),null,false);
  assert.deepEqual([...out.slice(0,4)],[0,0,0,255]);
  assert.ok(out[6]<out[10] && out[10]<out[14] && out[14]<out[18]);
  assert.ok(out[16]>out[12] && out[18]>out[16]);
  render(out,shepherd.pattern,null,true);
  assert.deepEqual(out,pixels);
});

// Check both sides of the visually important boundaries. The color used
// here is deliberately unrelated to the print's own colors.
for(const [scene,pairs] of [
  [offerings,[
    [[380,734],[406,803]], [[155,531],[67,539]], [[1069,758],[1126,666]],
    [[949,820],[947,871]], [[700,704],[602,708]], [[605,339],[536,290]],
    [[533,923],[385,949]], [[218,1147],[217,1183]], [[1031,93],[1057,242]],
  ]],
  [warning,[
    [[685,513],[638,517]], [[785,129],[771,80]], [[862,441],[843,513]],
    [[1091,198],[1157,208]], [[259,749],[265,815]], [[1103,812],[1210,819]],
    [[431,1192],[348,1097]], [[877,1108],[873,1150]], [[57,805],[55,893]],
  ]],
  [field,[
    [[220,383],[152,576]], [[253,883],[414,960]], [[951,584],[908,584]],
    [[742,613],[749,642]], [[646,730],[641,795]], [[455,542],[446,605]],
    [[1180,538],[1182,474]], [[1146,1010],[1035,1021]], [[743,966],[797,930]],
  ]],
  [brother,[
    [[886,1032],[879,1111]], [[808,878],[825,938]], [[691,1079],[613,1054]],
    [[361,451],[367,291]], [[211,620],[195,754]], [[334,817],[398,808]],
    [[1172,416],[1123,412]], [[501,361],[496,390]], [[1105,123],[1061,278]],
  ]],
  [nod,[
    [[347,482],[414,506]], [[426,579],[382,590]], [[362,625],[382,682]],
    [[1132,868],[1090,959]], [[1006,582],[911,579]], [[956,1136],[954,1159]], [[1126,1190],[1130,1156]],
    [[694,122],[689,372]], [[1083,737],[970,774]],
  ]],
]){
  test(scene.title+" keeps the foreground separate from nearby surfaces",()=>{
    const print=scene.engraving, data=readFileSync(new URL(print.map));
    const map=decodeAreas(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),print.width,scene.labels.length);
    const at=([x,y])=>map[y*print.width+x];
    for(const [inside,outside] of pairs){
      const painted=color({drawing:blank(scene),undo:[]},scene,"free",at(inside),"leaf");
      assert.equal(painted.drawing.colors[at(inside)],"leaf");
      assert.equal(painted.drawing.colors[at(outside)],null,inside+" bled into "+outside);
    }
  });
}

// Numbered completion should reproduce every pixel of the engraving.
// In Free Color, changing a single brush must not alter a neighboring area.
for(const scene of [offerings,warning,field,brother,nod]) {
  test(scene.title+" renders the original on completion and isolates custom fills",async()=>{
    const print=scene.engraving;
    const data=readFileSync(new URL(print.map));
    const map=decodeAreas(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),print.width,scene.pattern.length);
    const original=new Uint8ClampedArray(await sharp(readFileSync(new URL(print.original))).ensureAlpha().raw().toBuffer());
    const output=new Uint8ClampedArray(original.length);
    const render=printPlate(original,map,print,scene.pattern);
    render(output,scene.pattern,null,true);
    assert.equal(Buffer.compare(Buffer.from(original),Buffer.from(output)),0);
    const start={drawing:blank(scene),undo:[]};
    render(output,start.drawing.colors,null,false);
    const before=new Uint32Array(output.buffer.slice(0));
    const painted=color(start,scene,"free",0,"leaf");
    render(output,painted.drawing.colors,null,false);
    const after=new Uint32Array(output.buffer);
    let changed=0;
    for(let i=0;i<map.length;i++){
      if(before[i]===after[i])continue;
      assert.equal(painted.drawing.colors[map[i]],"leaf");
      changed++;
    }
    assert.ok(changed>0);
    render(output,start.drawing.colors,null,false);
    assert.equal(Buffer.compare(Buffer.from(before.buffer),Buffer.from(output)),0);
  });
}
