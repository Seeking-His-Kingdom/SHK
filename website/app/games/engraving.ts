import type { Ink, Scene } from "./colorArt.ts";
import type { Paint } from "./colorBook.ts";

export type Print = NonNullable<Scene["engraving"]>;

// Pairs of little-endian uint16s: area, then length. The same partition
// controls pointer hits and color fills, even at the edges of the print.
export function decodeAreas(buffer: ArrayBuffer, width: number, count: number) {
  const map=new Uint16Array(width*width);
  const data=new DataView(buffer);
  let cursor=0;
  for (let i=0;i<data.byteLength;i+=4) {
    const id=data.getUint16(i,true), length=data.getUint16(i+2,true);
    if (id>=count || !length || cursor+length>map.length) throw Error("Invalid area run");
    map.fill(id,cursor,cursor+length);
    cursor+=length;
  }
  if (cursor!==map.length) throw Error("Incomplete engraving");
  return map;
}

export function hitArea(map: Uint16Array, width: number, u: number, v: number) {
  if (u<0 || v<0 || u>=1 || v>=1) return -1;
  return map[Math.floor(v*width)*width+Math.floor(u*width)]!;
}

// Use one exposure per material, so adjacent folds colored with the same
// paint agree. The dark ink remains black. Light strokes can tint toward
// paper instead of clipping to a single flat RGB value.
function engravingLight(original: Uint8ClampedArray, map: Uint16Array, pattern: Ink[]) {
  const light=new Uint8ClampedArray(map.length);
  const byInk=new Map<Ink,Uint32Array>();
  const histograms=pattern.map(ink=>{
    if(!byInk.has(ink))byInk.set(ink,new Uint32Array(256));
    return byInk.get(ink)!;
  });
  for(let i=0,j=0;i<map.length;i++,j+=4){
    const r=original[j]!,g=original[j+1]!,b=original[j+2]!;
    const value=Math.max(r,g,b);
    light[i]=.42*value+.58*(.24*r+.65*g+.11*b);
    if(value>=85){
      const h=histograms[map[i]!]!, bin=light[i]!;
      h[bin]=h[bin]!+1;
    }
  }
  const white=new Map<Ink,number>();
  for(const [ink,h] of byInk){
    let remaining=h.reduce((a,b)=>a+b,0)*.72;
    let v=0;
    while(v<255 && (remaining-=h[v]!)>0)v++;
    white.set(ink,Math.max(128,Math.min(244,v)));
  }
  const base=pattern.map(ink=>white.get(ink)!);
  const shade=new Uint8ClampedArray(map.length);
  const glint=new Uint8ClampedArray(map.length);
  for(let i=0;i<map.length;i++){
    const value=light[i]!, level=base[map[i]!]!;
    if(value<=level){
      shade[i]=255*value/level;
    }else{
      glint[i]=Math.min(135,145*(value-level)/Math.max(44,255-level));
      shade[i]=255-glint[i]!;
    }
  }
  return {shade,glint};
}

// Precompute the ink opacity once. The dark lines are the permanent print,
// so even the smallest hatching stays visible when a space is erased.
export function printPlate(original: Uint8ClampedArray, map: Uint16Array, print: Print, pattern: Ink[]) {
  const tone=new Uint8Array(map.length);
  const edges=new Uint8Array(map.length);
  const runs:number[]=[];
  const parent=pattern.map((_,i)=>i);
  for(const area of print.freeAreas??[])for(const i of area)parent[i]=area[0]!;
  function seam(i:number,j:number){
    if(map[i]===map[j])return 0;
    // Bit 0 is a numbered seam. Bit 1 is a Free Color boundary.
    return parent[map[i]!]===parent[map[j]!] ? 1 : 3;
  }

  for (let i=0;i<map.length;i++) {
    if (map[i]!==map[i-1]) runs.push(i);
    const j=i*4;
    const light=Math.max(original[j]!,original[j+1]!,original[j+2]!);
    tone[i]=Math.min(255,Math.round(light*1.16));
    edges[i]=(i%print.width ? seam(i,i-1) : 0) | (i>=print.width ? seam(i,i-print.width) : 0);
  }
  runs.push(map.length);
  const rgb=(hex:string)=>[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16));
  const palette=new Map(print.inks.map(ink=>[ink,rgb(print.palette[ink].hex)]));
  const paper=[255,252,243], glow=[255,218,110];
  let lighting: ReturnType<typeof engravingLight> | undefined;
  let lastNumbered:boolean | undefined;
  let previous: (number[]|null)[]=[];
  let lastOutput: Uint8ClampedArray | undefined;
  return (output: Uint8ClampedArray, colors: Paint[], selected?: Paint, numbered=true)=>{
    // Correct choices reveal the exact source pixels. Other Free Color
    // choices lay a new pigment under the same original hatch marks.
    const paints=pattern.map((ink,i)=>{
      const c=colors[i];
      if (numbered && ink===c) return null;
      if (c) return palette.get(c)!;
      return numbered && ink===selected ? glow : paper;
    });
    if(!numbered && print.freeAreas)lighting??=engravingLight(original,map,pattern);
    // Most taps change just one space. Skip runs that already have
    // the desired pigment in this output buffer.
    const update=paints.map((paint,id)=>lastOutput!==output || lastNumbered!==numbered || paint!==previous[id]);
    for (let run=0;run<runs.length-1;run++) {
      const first=runs[run]!, end=runs[run+1]!;
      const id=map[first]!;
      if (!update[id]) continue;
      const paint=paints[id];
      if (!paint) {
        output.set(original.subarray(first*4,end*4),first*4);
        continue;
      }
      const empty=paint===paper || paint===glow;
      for (let i=first,j=first*4;i<end;i++,j+=4) {
        const shaded=!empty && !numbered && lighting;
        const strength=shaded ? shaded.shade[i]!/255 :
          empty ? (0.25+0.75*tone[i]!/255)*((edges[i]! & (numbered?1:2)) ? .66 : 1) : tone[i]!/255;
        const shine=shaded ? shaded.glint[i]! : 0;
        output[j]=paint[0]!*strength+shine;
        output[j+1]=paint[1]!*strength+shine;
        output[j+2]=paint[2]!*strength+shine;
        output[j+3]=255;
      }
    }
    lastOutput=output;
    lastNumbered=numbered;
    previous=paints;
  };
}
