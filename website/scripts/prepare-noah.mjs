// Offline authoring. Run node scripts/prepare-noah.mjs [--call | --building | --entry | --rising | --mountains | --waiting | --olive | --dry | --altar | --covenant] --outline first.
// Review the white glass and a false-color fill before assigning any paint.
import { Buffer } from "node:buffer";
import { argv } from "node:process";
import console from "node:console";
import { fileURLToPath, URL } from "node:url";
import { traceAltar, altarInks, altarPalette } from "./noah-altar.mjs";
import { traceDry, dryInks, dryPalette } from "./noah-dry.mjs";
import { traceOlive, oliveInks, olivePalette } from "./noah-olive.mjs";
import { traceWaiting, waitingInks, waitingPalette } from "./noah-waiting.mjs";
import { traceMountains, mountainsInks, mountainsPalette } from "./noah-mountains.mjs";
import { traceRising, risingInks, risingPalette } from "./noah-rising.mjs";
import { traceEntry, entryPalette, entryInks } from "./noah-entry.mjs";
import { traceBuilding, buildingPalette, buildingInks } from "./noah-building.mjs";
import { traceCall, callPalette, callInks } from "./noah-call.mjs";
import { traceCovenant, covenantPalette, bowPigment } from "./noah-covenant.mjs";
import { encode } from "./engraving-areas.mjs";
import sharp from "sharp";
import { gzipSync } from "node:zlib";
import { glassTexture, printPlate } from "../app/games/engraving.ts";
import {writeFileSync} from "node:fs";
const covenant=argv.includes("--covenant");
const call=argv.includes("--call");
// Pictures with their own monochrome trace share the same pane, label
// and texture pipeline. Only their contours and pigment choices differ.
const drawings={
  building:{trace:traceBuilding,inks:buildingInks,palette:buildingPalette},
  entry:{trace:traceEntry,inks:entryInks,palette:entryPalette},
  rising:{trace:traceRising,inks:risingInks,palette:risingPalette},
  mountains:{trace:traceMountains,inks:mountainsInks,palette:mountainsPalette},
  waiting:{trace:traceWaiting,inks:waitingInks,palette:waitingPalette},
  olive:{trace:traceOlive,inks:oliveInks,palette:olivePalette},
  dry:{trace:traceDry,inks:dryInks,palette:dryPalette},
  altar:{trace:traceAltar,inks:altarInks,palette:altarPalette},
};
const selected=Object.keys(drawings).filter(name=>argv.includes("--"+name));
if(selected.length+Number(call)+Number(covenant)>1)throw Error("Choose one Noah picture at a time.");
const page=selected[0] ?? (call ? "call" : covenant ? "covenant" : "wickedness");
const drawing=drawings[page];
const base=fileURLToPath(new URL("../app/games/noah-"+page,import.meta.url));
const source=base+".png";
const {data,info:{width:w,height:h}}=await sharp(source).removeAlpha().raw().toBuffer({resolveWithObject:true});
if(w!==1254||w!==h)throw Error('Unexpected original size');
const size=w*h;
const value=Uint8Array.from({length:size},(_,i)=>Math.max(data[3*i],data[3*i+1],data[3*i+2]));
function panes(ink) {
  const ids=new Int32Array(size).fill(-1), queue=new Uint32Array(size), fields=[];
  for (let start=0;start<size;start++) {
    if(ink[start]||ids[start]>=0)continue;
    const id=fields.length;
    let end=1;
    ids[start]=id;queue[0]=start;
    for(let j=0;j<end;j++){
      const i=queue[j];
      for(const k of [i-1,i+1,i-w,i+w]){
        if(ink[k]||ids[k]!==-1||Math.abs(k%w-i%w)>1)continue;
        queue[end++]=k;ids[k]=id;
      }
    }
    fields.push({area:end,start});
  }
  return {ids,fields};
}
// Find the dark leading relative to its local highlights in a monochrome
// value plane. No color labels enter the outline or connected components.
function outline(){
  const ink=new Uint8Array(size), smooth=new Uint8Array(size);
  for(let i=w;i<size-w;i++){
    smooth[i]=(4*value[i]+value[i-1]+value[i+1]+value[i-w]+value[i+w])/8;
  }
  for(let i=0;i<size;i++){
    if(i%w<2||i%w>=w-2||i<2*w||i>=size-2*w){ink[i]=1;continue;}
    const v=smooth[i];
    if(v<=(call ? 14 : covenant && i%w<232 ? 17 : 29)){ink[i]=1;continue;}
    if(v>144)continue;
    const x=i%w,y=Math.floor(i/w);
    const camp=(x>496&&x<1190&&y>575&&y<1010)||(x>1055&&x<1142&&y>505&&y<=575);
    const ground=covenant&&y>400&&x>340&&!camp;
    if(ground&&v>56)continue;
    const contrast=call ? .445 : !covenant ? .39 : ground ? .32 : camp ? .43 : .425;
    for(const step of [1,w,w+1,w-1]){
      const a=Math.max(smooth[i+step*3]??0,smooth[i+step*6]??0);
      const b=Math.max(smooth[i-step*3]??0,smooth[i-step*6]??0);
      if(v<=contrast*Math.min(a,b)+(covenant ? .085 : .096)*Math.max(a,b)){ink[i]=1;break;}
    }
  }
  return ink;
}
function filter(ink,r,dilate){
 const out=ink.slice();
 const offsets=[];
 for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(i*i+j*j<=r*r+1)offsets.push(i*w+j);
 for(let i=0;i<size;i++){
  if(ink[i]===dilate)continue;
  for(const k of offsets)if(ink[i+k]===dilate){out[i]=dilate;break;}
 }
 return out;
}
const fineInk=await drawing?.trace(value,w,h,data);
const ink=fineInk ? filter(filter(fineInk,1,1),1,0) : filter(filter(outline(),2,1),2,0);

async function traceWickedness(){
  // Dark guides close seams at specific landmarks in this drawing. Close
  // fire against the skyline and preserve the smaller tongues of flame.
  const guides=[
   "M704 279 Q704 264 719 249 L723 257 L734 231 L740 259 L748 250 L746 278",
   "M714 276 L727 263 L732 250 L733 265 L740 258 L736 275",
   "M1115 313 Q1116 291 1139 279 L1140 287 Q1150 269 1169 258 L1163 281 L1179 273 L1170 306",
   "M1129 310 Q1131 299 1146 293 L1158 278 L1151 297 L1161 292 L1156 308",
   "M953 222 Q951 211 969 196 L976 182 L979 204 L990 190 L984 218",
   "M1084 163 L1082 146 L1092 132 L1092 147 L1114 114 L1109 142 L1122 132 L1113 162",
   // Individual wall faces, palm trunk, shop and street.
   "M279 203 L279 277 M325 362 L325 385 M785 291 L786 300 L791 300 L790 290 Z",
   "M908 209 L910 247 M1197 238 L1209 242 M1206 263 L1197 299 M1029 221 L1040 218 M1118 308 Q1116 296 1139 277 L1140 286 M1162 275 L1178 271 L1171 306",
   "M625 436 L617 465 L616 479 M19 667 Q65 646 87 574 L89 562 M124 407 H148",
   // Keep the robe, hand, arm and wrist separate at the raised hand.
   "M388 690 Q399 684 407 661 M408 710 Q442 731 473 738 M680 738 Q703 745 715 767",
   "M289 460 Q310 427 336 417 M858 925 Q810 971 799 1088 M849 1097 Q847 1033 896 965 M1189 1022 Q1128 1026 1116 1086"
  ];
  const mask=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><path d="'+guides.join(' ')+'" fill="none" stroke="white" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/></svg>')).extractChannel("alpha").raw().toBuffer();
  for(let i=0;i<size;i++)if(mask[i]>=110)ink[i]=1;
}
const bands=covenant ? await traceCovenant(ink,w,h) : undefined;
if(call)await traceCall(ink,w,h);
else if(!covenant && !fineInk)await traceWickedness();
const {ids,fields}=panes(ink);
// Estimate the widest interior point of each pane for labels and Find.
const dist=new Float32Array(size);
for(let i=0;i<size;i++)if(!ink[i])dist[i]=Math.min(dist[i-1]+1,dist[i-w]+1,dist[i-w-1]+1.414,dist[i-w+1]+1.414);
for(let i=size-1;i>=0;i--)if(!ink[i]){
 const f=fields[ids[i]];
 const r=dist[i]=Math.min(dist[i],dist[i+1]+1,dist[i+w]+1,dist[i+w+1]+1.414,dist[i+w-1]+1.414);
 if(!f.radius||f.radius<r){f.radius=r;f.x=i%w;f.y=Math.floor(i/w);}
}
// Specks and details narrower than a number even at maximum zoom stay
// in the black leading. Never merge them across an outline into a pane.
const spaces=fields.filter(f=>fineInk || call || covenant
  ? f.radius>=3.8 || (f.radius>=3 && f.area>=90)
  : f.radius>=4.8);
spaces.forEach((f,i)=>{f.id=i;});
const map=Uint16Array.from(ids,i=>fields[i]?.id??0xffff);
if(bands){
  const bandIds=spaces.map(f=>bands[f.y*w+f.x]);
  for(let i=0;i<size;i++)if(map[i]!==0xffff && bandIds[map[i]]!==bands[i])throw Error("Open rainbow seam at "+i);
  for(let i=1;i<=14;i++)if(!bandIds.includes(i))throw Error("Missing rainbow band "+i);
}
// Trace the same four-connected mask for the printable vector file.
// A corner-only contact never joins panes. Trace inner contours too.
function vector(map,spaces) {
  const stride=w+1, moves=[1,stride,-1,-stride];
  const borders=spaces.map(()=>new Map());
  function edge(id,p,d){
    const border=borders[id];
    border.set(p,(border.get(p)??0)|(1<<d));
  }
  for(let i=0;i<size;i++){
    const id=map[i];
    if(id===0xffff)continue;
    const p=i+Math.floor(i/w);
    if(id!==map[i-w])edge(id,p,0);
    if(id!==map[i+1])edge(id,p+1,1);
    if(id!==map[i+w])edge(id,p+stride+1,2);
    if(id!==map[i-1])edge(id,p+stride,3);
  }
  // Remove subpixel stair steps without straightening the garment folds.
  function simplify(points,a,b){
    const [x,y]=points[a], dx=points[b][0]-x, dy=points[b][1]-y;
    let best=.68, split;
    for(let i=a+1;i<b;i++){
      const u=points[i][0]-x, v=points[i][1]-y;
      const t=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy)||0));
      const delta=Math.hypot(u-t*dx,v-t*dy);
      if(delta>best){best=delta;split=i;}
    }
    return split ? simplify(points,a,split)+simplify(points,split,b) : " "+points[b].join(" ");
  }
  const lines=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'">',
   '<rect width="100%" height="100%"/><g fill="white" fill-rule="evenodd">'];
  for(const [id,border] of borders.entries()){
    let path="";
    while(border.size){
      const start=border.keys().next().value;
      let p=start,d=0;
      const points=[[p%stride,Math.floor(p/stride)]];
      do{
        const bits=border.get(p);
        d=[(d+1)%4,d,(d+3)%4,(d+2)%4].find(j=>bits&(1<<j));
        if(d===undefined)throw Error("Broken contour "+id);
        const rest=bits^(1<<d);
        if(rest)border.set(p,rest);else border.delete(p);
        p+=moves[d];
        points.push([p%stride,Math.floor(p/stride)]);
      }while(p!==start);
      path+="M"+points[0].join(" ")+simplify(points,0,points.length-1)+"Z";
    }
    lines.push('<path id="pane-'+id+'" d="'+path+'"/>');
  }
  return lines.concat("</g></svg>","").join("\n");
}

const svg=vector(map,spaces);
writeFileSync(base+".svg",svg);
writeFileSync(base+".areas.bin",encode(map));
console.log(spaces.length,"independent panes");
// --outline writes only the template and game geometry for review.
if (!argv.includes("--outline")) {
  // Only now sample pigment, away from lead edges. One glass pane gets
  // one number, regardless of how many different highlights it contains.
  const palette=drawing?.palette ?? (call ? callPalette : covenant ? covenantPalette : undefined) ?? [["indigo","midnight","#241d5d"],
    ["blue","lapis","#24448c"],
    ["sapphire","periwinkle","#5b6bbc"],
    ["aqua","sky blue","#66b5dc"],
    ["haze","lavender","#b4afd8"],
    ["coral","amethyst","#5e468c"],
    ["wool","mauve","#986888"],
    ["pine","forest","#33551d"],
    ["leaf","olive","#87a331"],
    ["teal","deep jade","#235248"],
    ["meadow","jade","#6d9877"],
    ["rose","scarlet","#d71b18"],
    ["rust","crimson","#950b0e"],
    ["umber","walnut","#582316"],
    ["ochre","chestnut","#923f09"],
    ["clay","copper","#d07117"],
    ["honey","ochre","#ed930a"],
    ["peach","apricot","#fa9b3e"],
    ["amber","amber","#ffb71c"],
    ["gold","gold","#ffd330"],
    ["straw","sunlight","#ffe97b"],
    ["linen","ivory","#ffdaa1"],
    ["sand","sandstone","#f6b269"],
    ["lime","rose stone","#b28a79"]];
  const swatches=palette.map(([, ,hex])=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)));
  const values=spaces.map(()=>[0,0,0,0]);
  for(let i=0;i<size;i++){
    if(map[i]===0xffff||dist[i]<2.5)continue;
    const sum=values[map[i]];
    for(let c=0;c<3;c++)sum[c]+=data[i*3+c];
    sum[3]++;
  }
  const muted=[];
  if(bands){
    // On an arc the widest point can be right at one tip. Prefer a point
    // near the middle of its span with room on both sides of the label.
    const spans=spaces.map(({x,y},id)=>{
      const band=bands[x+w*y];
      if(band && band<=7)muted.push(id);
      return band ? {left:w,right:0,best:Infinity} : null;
    });
    for(let i=0;i<size;i++){
      const span=spans[map[i]];
      if(!span)continue;
      span.left=Math.min(i%w,span.left);
      span.right=Math.max(i%w,span.right);
    }
    for(let i=0;i<size;i++){
      const span=spans[map[i]], pane=spaces[map[i]];
      if(!span || dist[i]<Math.max(3.1,pane.radius-.8))continue;
      const score=Math.abs(i%w-(span.left+span.right)/2)-dist[i];
      if(score<span.best){
        span.best=score;
        pane.x=i%w; pane.y=Math.floor(i/w);
      }
    }
    for(const pane of spaces)pane.radius=dist[pane.x+w*pane.y];
  }
  const assigned=drawing ? drawing.inks(map,w) : call ? callInks(map,w) : undefined;
  const rows=spaces.map(({x,y,radius},id)=>{
    const sum=values[id], rgb=sum.slice(0,3).map(n=>n/sum[3]);
    // Compare hue as well as brightness so a fleck of glare doesn't
    // turn copper into red, or a shadow turn foliage into the night sky.
    const scores=swatches.map(sample=>sample.reduce((total,n,c)=>total+(n-rgb[c])**2+0.65*(n-Math.max(...sample)*rgb[c]/Math.max(...rgb))**2,0));
    const ink=assigned?.get(id) ?? (bands && bowPigment(bands[x+w*y])) ?? palette[scores.indexOf(Math.min(...scores))][0];
    return [ink,x,y,Math.floor(radius*10)/10];
  });

  // When zoom crops a long pane, its number can move to another
  // point in that same pane. Keep just the deepest point per small tile.
  const tiles=spaces.map(()=>new Map());
  for(let i=0;i<size;i++){
    if(map[i]===0xffff || dist[i]<3)continue;
    const id=map[i], x=i%w, y=Math.floor(i/w);
    if(Math.max(Math.abs(x-spaces[id].x),Math.abs(y-spaces[id].y))<30)continue;
    const tile=Math.floor(x/36)+w*Math.floor(y/36);
    const current=tiles[id].get(tile);
    if(current===undefined || dist[current]<dist[i])tiles[id].set(tile,i);
  }
  const format=rows.map((row,i)=>JSON.stringify(row)+","+(i%4===3?"\n":" ")).join("");
  writeFileSync(base+".ts",[
    "// Generated by scripts/prepare-noah.mjs after outline review.",
    'import type { Ink } from "./colorArt.ts";',
    'export const palette = {',
    ...palette.map(([key,name,hex])=>'  '+key+':{ name:"'+name+'", hex:"'+hex+'" },'),
    '};',
    ...(muted.length ? ['export const muted: number[] = '+JSON.stringify(muted)+';'] : []),
    'export const anchors: Record<number,[number,number,number][]> = {',
    ...tiles.flatMap((tile,id)=>tile.size ? ['  '+id+':'+JSON.stringify([...tile.values()].map(i=>[i%w,Math.floor(i/w),Math.floor(dist[i]*10)/10]))+','] : []),
    '};',
    '// Ink, label center in source pixels, clearance from the nearest edge.',
    'export const panes: [Ink,number,number,number][] = [',
    format.trimEnd(),'];',''
  ].join("\n"));
  // The gallery shows the finished game, including the new lead lines.
  const pattern=rows.map(([ink])=>ink);
  const print={width:w,glass:{muted},inks:palette.map(([key])=>key),
    palette:Object.fromEntries(palette.map(([key,name,hex])=>[key,{name,hex}]))};
  const original=new Uint8ClampedArray(await sharp(source).ensureAlpha().raw().toBuffer());
  writeFileSync(base+".texture.bin",gzipSync(glassTexture(original,map,pattern.length),{level:9}));
  const finished=new Uint8ClampedArray(original.length);
  printPlate(original,map,print,pattern)(finished,pattern,null,true);
  await sharp(finished,{raw:{width:w,height:h,channels:4}}).resize(500).webp({quality:92}).toFile(base+".webp");
  console.log(new Set(rows.map(row=>row[0])).size,"colors in use");
}
