// From website: node scripts/prepare-cain.mjs [scene]. No image resampling.
// First check Free Color with --proof <folder>. Only the final pass assigns inks.
// Each row names a material and marks one point per distinct space, in source
// pixels. A + joins adjacent parts of one surface for a single Free Color tap.
// Keep order stable once published. The field index doubles as the save slot.
import console from "node:console";
import { writeFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import { join } from "node:path";
import { argv } from "node:process";
import sharp from "sharp";
import { partition, encode } from "./engraving-areas.mjs";
import { drawings } from "./cain-surfaces.mjs";
const proof=argv.includes("--proof") ? argv[argv.indexOf("--proof")+1] : "";
const width=1254;

// A few open contours need explicit protection where hatching runs
// from one material into the next. Follow the print at native resolution.
function guides(name,data,seeds){
  const overlay=new Uint16Array(width*width);
  const regions=[null];
  function polygon(material,...points){
    const index=regions.push(material)-1;
    for(let y=0;y<width;y++){
      const hits=[];
      for(let i=0,j=points.length-2;i<points.length;j=i,i+=2){
        const u=points[j+1],v=points[i+1];
        if((u>y)!==(v>y))hits.push(Math.round(points[j]+(y-u)*(points[i]-points[j])/(v-u)));
      }
      hits.sort((a,b)=>a-b);
      for(let p=0;p<hits.length;p+=2)overlay.fill(index,y*width+hits[p],y*width+hits[p+1]);
    }
  }
  if(name==="offerings"){
    polygon("mountain",0,203,137,171,242,204,252,246,0,310);
    polygon("mountain",384,266,593,201,720,239,764,228,809,237,759,367,604,399,389,371);
    polygon("skin",324,259,354,251,390,246,424,243,474,250,442,295,427,295,412,330,399,324,372,308,347,326,343,294);
    polygon("hair",322,261,354,251,336,279,354,310,376,306,399,324,361,364,314,327,310,299);
    polygon("hair",932,269,961,261,988,293,999,321,985,406,951,430,915,387,907,343,887,340,916,319,945,315,944,288);
    polygon("skin",829,259,915,229,931,245,947,287,948,310,918,311,885,338,869,321,858,300);
    polygon("mountain",711,244,767,230,806,238,863,307,899,350,865,385,818,371,761,381);
    polygon("mountain",1023,231,1125,205,1130,267,1066,285);
    polygon("rays",1022,46,1136,78,1114,205,1024,229,997,175,921,133);
  }
  if(name==="field"){
    polygon("sky",0,0,1254,0,1254,278,1090,292,910,285,754,224,727,228,596,194,444,225,0,250);
    polygon("mountain",439,228,594,194,723,231,755,226,918,279,1045,286,1254,278,1254,304,839,306,536,305,438,326);
    polygon("path",627,948,669,917,789,897,703,874,734,871,825,893,731,930,825,987,839,1022,789,1033,716,994);
    polygon("hair",250,525,296,456,323,450,362,389,341,474,266,611,231,623);
  }
  if(name==="brother"){
    polygon("purple",0,132,104,117,164,117,210,87,265,70,315,87,353,95,377,53,433,32,470,41,508,15,554,8,599,20,616,41,654,31,691,46,719,51,783,60,695,82,516,118,414,157,254,186,0,208);
    polygon("purple",419,200,610,162,676,141,747,136,777,155,593,187);
    polygon("sunset",0,210,222,193,396,181,526,185,727,156,932,235,1019,249,1254,233,1254,284,1193,280,1047,305,932,313,832,312,775,321,594,303,520,281,476,283,364,253,211,277,106,247,0,259);
    polygon("staff",507,956,658,904,867,822,1056,749,1209,682,1228,687,1231,704,1211,715,973,825,716,932,558,997,456,1037,412,1042,411,1003);
  }
  if(name==="nod"){
    polygon("trim",439,455,414,445,385,459,358,511,324,571,292,602,252,632,232,670,211,720,183,734,101,735,55,756,36,787,74,755,128,748,177,748,211,731,235,698,251,653,280,622,310,602,331,580,361,525,394,472,413,457);
    polygon("road",0,1107,173,1047,319,997,431,874,633,836,791,801,850,775,814,742,730,711,631,683,636,665,716,643,846,615,967,582,974,571,909,551,764,526,749,514,777,502,984,470,1060,454,1052,448,987,429,991,422,1030,416,1013,426,1073,444,1081,454,1055,464,795,508,786,518,998,555,1035,572,1035,584,993,605,768,654,728,677,777,692,967,728,1020,762,1019,809,938,858,803,904,653,977,524,1067,324,1161,85,1254,0,1254);
    polygon("dusk",0,301,180,301,301,280,537,262,651,316,745,320,603,397,467,434,302,419,118,389,0,388);
    polygon("sunset",582,396,737,326,840,304,1135,223,1254,178,1254,336,1218,339,1027,394,846,369,681,399);
  }
  if(name==="warning"){
    polygon("shade",114,1188,572,1108,695,1085,768,1102,878,1069,994,1096,759,1175,559,1254,0,1254,0,1221);
  }
  const types=seeds.map(([m])=>m);
  return (j,id)=>{
    const r=data[3*j],g=data[3*j+1],b=data[3*j+2];
    const m=types[id], band=regions[overlay[j]];
    if(name==="brother"){
      if(band==="staff" && (m==="dust" || m==="night") && r>90)return 1500;
      if(band==="sunset" && ["dusk","mountain","purple"].includes(m))return 1300;
      if(band==="purple" && m==="dusk")return 800;
      if(band!=="staff" && m==="staff" && b>r)return 2300;
      if(b>r*1.36 && b>67 && g<b*1.14 && ["dust","pasture"].includes(m))return 900;
      if(m==="night" && r>140 && r>1.5*b)return 1200;
    }
    if(name==="nod"){
      if(band==="trim" && m==="blue" && r>88 && g>b)return 1900;
      if(band!=="trim" && m==="trim" && b>g*1.25)return 150;
      if(band==="road" && ["shade","earth","ridge"].includes(m) && j<width*869)return 200;
      if(band!=="road" && m==="road" && j<width*869)return 110;
      if(band==="sunset" && ["storm","purple","dusk","mountain"].includes(m))return 400;
      if(band==="dusk" && ["storm","mountain","sunset"].includes(m))return 350;
      if(band!=="dusk" && m==="dusk")return 350;
      if(m==="thorn" && g>147 && r>196)return 180;
    }
    if(name==="warning" && band==="shade" && m==="paving" && r<110 && b>r)return 1500;
    if(band && band!==m && (["sky","mountain","rays"].includes(band) ? ["sky","mountain","rays"].includes(m) : ["skin","hair"].includes(band) && ["skin","hair"].includes(m)))return 2200;

    if(name==="field" && b>142 && b>1.3*r && m==="hair")return 2400;
    if(name!=="brother" && g>95 && g>r*1.08 && g>b*1.55 && !["leaves","shrub","grass","shadow"].includes(m))return 1700;
    if(name!=="nod" && name!=="brother" && b>110 && b>r*1.6 && b>g*1.12 && !["sky","mountain","blue","iris","shadow","dusk","storm","purple"].includes(m))return 1600;
    if(name!=="nod" && r>170 && g>116 && b<g*.36 && r>g*1.1 && ["blue","mantle"].includes(m))return 550;
    if(["field","offerings"].includes(name) && r>135 && b>152 && g>170 && m==="grass")return 1400;
    return 0;
  };
}

// Allow an anchor to follow a slim shape, then put its number away
// from the edges of that shape and neighboring labels.
function placeLabels(ids,seeds) {
  const margin=new Uint16Array(ids.length);
  for(let i=0;i<ids.length;i++) {
    if(i>=width && i%width && ids[i]===ids[i-1] && ids[i]===ids[i-width])
      margin[i]=1+Math.min(margin[i-1],margin[i-width]);
  }
  for(let i=ids.length-1;i>=0;i--) {
    margin[i]=i+width>=ids.length || (i+1)%width===0 || ids[i]!==ids[i+1] || ids[i]!==ids[i+width]
      ? 0 : Math.min(margin[i],1+Math.min(margin[i+1],margin[i+width]));
  }
  const best=new Float64Array(seeds.length).fill(-Infinity);
  const picks=seeds.map(s=>s.slice());
  const order=seeds.map((_,i)=>i).sort((a,b)=>margin[seeds[a][2]*width+seeds[a][1]]-margin[seeds[b][2]*width+seeds[b][1]]);
  const occupied=new Uint8Array(ids.length);
  function mark(x,y){
    for(let dy=-35;dy<=35;dy++){
      const d=Math.floor(Math.sqrt(1295-dy*dy));
      occupied.fill(1,Math.max(0,(y+dy)*width+x-d),Math.max(0,(y+dy)*width+x+d+1));
    }
  }
  for(const id of order){
    const [,a,b]=seeds[id];
    for(let y=Math.max(b-60,19);y<=Math.min(b+60,width-20);y++){
      for(let x=Math.max(a-60,19);x<=Math.min(a+60,width-20);x++){
        const i=y*width+x;
        if(ids[i]!==id||occupied[i])continue;
        const score=Math.min(19,margin[i])-.12*Math.hypot(x-a,y-b);
        if(score>best[id]) { best[id]=score; picks[id][1]=x; picks[id][2]=y; }
      }
    }
    mark(picks[id][1],picks[id][2]);
  }
  return picks;
}

for(const [name,spec] of Object.entries(drawings)){
  if(argv[2] && !argv[2].startsWith("-") && name!==argv[2]) continue;
  const file=ext=>fileURLToPath(new URL("../app/games/cain-"+name+ext,import.meta.url));
  const {data,info}=await sharp(file(".png")).removeAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==width || info.height!==width || info.channels!==3) throw Error(name);
  const anchors=[], groups=[];
  for(const row of spec.trim().split("\n")){
    if(!row || row.startsWith("#")) continue;
    const [surface,...spaces]=row.split(/\s+/);
    for(const space of spaces){
      const group=[];
      for(const pair of space.split("+")){
        const [x,y]=pair.split(",").map(Number);
        if(!(x>=19&&x<1235&&y>=19&&y<1235)) throw Error(row);
        group.push(anchors.length);
        anchors.push([surface,x,y,groups.length]);
      }
      groups.push(group);
    }
  }
  const ids=partition(data,width,anchors,{radius:3,edgeWeight:.001,colorWeight:.32,penalty:()=>guides(name,data,anchors)});
  // Discard subdivisions through open pigment. A run of nearly black
  // printing ink between two anchors can support a numbered subdivision,
  // but crossing bright paper with no outline cannot. Only combine
  // neighboring points that the artist marked as one Free Color surface.
  const seams=new Map();
  function sample(i,j){
    const a=ids[i],b=ids[j];
    if(a===b || anchors[a][3]!==anchors[b][3])return;
    const key=Math.min(a,b)*anchors.length+Math.max(a,b);
    if(!seams.has(key))seams.set(key,{a,b,total:0,dark:0});
    const line=seams.get(key);
    line.total++;
    const value=Math.min(Math.max(data[i*3],data[i*3+1],data[i*3+2]),Math.max(data[j*3],data[j*3+1],data[j*3+2]));
    if(value<102)line.dark++;
  }
  for(let i=0;i<ids.length;i++){
    if(i%width)sample(i,i-1);
    if(i>=width)sample(i,i-width);
  }
  const links=anchors.map((_,i)=>i);
  const root=i=>links[i]===i ? i : root(links[i]);
  for(const {a,b,dark,total} of seams.values()){
    if(total>12 && dark<total*.56)links[root(b)]=root(a);
  }
  const keep=anchors.map((_,i)=>i).filter(i=>root(i)===i);
  const index=anchors.map((_,i)=>keep.indexOf(root(i)));
  for(let i=0;i<ids.length;i++)ids[i]=index[ids[i]];
  const seeds=placeLabels(ids,keep.map(i=>anchors[i]));
  const sizes=new Uint32Array(seeds.length);
  const neighbors=seeds.map(()=>new Set());
  function edge(i,j){
    if(ids[i]===ids[j]) return;
    neighbors[ids[i]].add(ids[j]);
    neighbors[ids[j]].add(ids[i]);
  }
  for(let i=0;i<ids.length;i++){
    sizes[ids[i]]++;
    if(i%width)edge(i,i-1);
    if(i>=width)edge(i,i-width);
  }
  // Never join through another object, even for the same material.
  const areas=[];
  for(const raw of groups){
    const group=raw.map(i=>index[i]);
    const rest=new Set(group);
    for(const n of group){
      if(!rest.delete(n))continue;
      const touching=[n];
      for(const id of touching)for(const next of neighbors[id])if(rest.delete(next))touching.push(next);
      areas.push(touching);
    }
  }
  let errors=0;
  for(const [i,[m,x,y]] of seeds.entries()){
    if(sizes[i]<=300){ console.log("small",m,x,y,sizes[i]); errors++; }
    for(const [,a,b] of seeds.slice(0,i))if(Math.hypot(a-x,b-y)<36){
      console.log("close",x,y,a,b);errors++;
    }
  }
  console.log(name,areas.length,"Free Color spaces,",seeds.length,"labels");
  if(proof){
    // Diagnostic rendering of the map only. Adjacent regions get contrasting
    // pigments even when both represent wheat or two folds of a tunic.
    const colors=areas.map((_,i)=>[0,2,4].map(p=>Math.round(148+104*Math.cos(i*2.4+p))));
    const rgb=[];
    for(const [a,group] of areas.entries())for(const id of group)rgb[id]=colors[a];
    const pixels=new Uint8Array(data.length);
    for(let i=0;i<ids.length;i++){
      const j=3*i, v=Math.min(1,Math.max(data[j],data[j+1],data[j+2])/176);
      for(let k=0;k<3;k++) pixels[j+k]=rgb[ids[i]][k]*v;
    }
    await sharp(pixels,{raw:info}).resize(850).png().toFile(join(proof,name+".png"));
    continue;
  }
  if(errors) throw Error(name);
  const {swatches}=await import("./cain-inks.mjs");
  const fields=seeds.map(([m,x,y])=>{
    const ink=name==="warning" && m==="shadow" ? "blue" : swatches[m];
    if(!ink)throw Error(m);
    return [ink,x,y];
  });
  const rows=[];
  for(let i=0;i<fields.length;i+=5)rows.push("  "+fields.slice(i,i+5).map(f=>JSON.stringify(f)).join(",")+",");
  writeFileSync(file(".ts"),[
    "// Generated by scripts/prepare-cain.mjs. Keep the .areas.bin file in sync.",
    'import type { Ink } from "./colorArt.ts";',
    "export const fields: [Ink,number,number][] = [",...rows,"];",
    "export const joins: number[][] = [",
    ...areas.filter(g=>g.length>1).map(g=>"  "+JSON.stringify(g)+","),"];","",
  ].join("\n"));
  writeFileSync(file(".areas.bin"),encode(ids));
}
