import type { Ink, Scene } from "./colorArt.ts";
import type { Paint } from "./colorBook.ts";

export type Print = NonNullable<Scene["engraving"]>;

// Only stained glass reserves this ID. Lead is visible but never paintable.
const lead=0xffff;

// Pairs of little-endian uint16s: area, then length. The same partition
// controls pointer hits and color fills, even at the edges of the print.
export function decodeAreas(buffer: ArrayBuffer, width: number, count: number, glass=false) {
  const map=new Uint16Array(width*width);
  const data=new DataView(buffer);
  let cursor=0;
  for (let i=0;i<data.byteLength;i+=4) {
    const id=data.getUint16(i,true), length=data.getUint16(i+2,true);
    if ((id>=count && !(glass && id===lead)) || !length || cursor+length>map.length) throw Error("Invalid area run");
    map.fill(id,cursor,cursor+length);
    cursor+=length;
  }
  if (cursor!==map.length) throw Error("Incomplete engraving");
  return map;
}

export function hitArea(map: Uint16Array, width: number, u: number, v: number) {
  if (u<0 || v<0 || u>=1 || v>=1) return -1;
  const id=map[Math.floor(v*width)*width+Math.floor(u*width)]!;
  return id===lead ? -1 : id;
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

// Neutral texture relative to each pane. A deep blue pane painted yellow
// must look yellow, with the glass grain still visible under the new hue.
function glassLight(original:Uint8ClampedArray, map:Uint16Array, count:number) {
  const sum=new Float64Array(count), pixels=new Uint32Array(count);
  const shade=new Uint8ClampedArray(map.length), glint=new Uint8ClampedArray(map.length);
  for(let i=0,j=0;i<map.length;i++,j+=4){
    const id=map[i]!;
    if(id===lead)continue;
    const value=.24*original[j]!+.65*original[j+1]!+.11*original[j+2]!;
    shade[i]=value;
    sum[id]=sum[id]!+value;
    pixels[id]=pixels[id]!+1;
  }
  const average=sum.map((n,id)=>n/Math.max(1,pixels[id]!));
  for(let i=0;i<map.length;i++){
    const id=map[i]!;
    if(id===lead)continue;
    const delta=(shade[i]!-average[id]!)/Math.max(56,average[id]!);
    glint[i]=Math.min(68,delta*115);
    shade[i]=Math.max(165,255+Math.min(0,delta)*150)-glint[i]!;
  }
  return {shade,glint};
}

// For glass, the source image contributes only light and texture. Encode
// the existing shade (165..255) or glint (1..68) in a single byte. There
// is no need to ship a full RGB painting to reconstruct these two values.
export function glassTexture(original:Uint8ClampedArray,map:Uint16Array,count:number) {
  const {shade,glint}=glassLight(original,map,count);
  return Uint8Array.from(shade,(strength,i)=>map[i]===lead ? 0 : glint[i]! ? 90+glint[i]! : strength-165);
}

// Precompute the ink opacity once. The dark lines are the permanent print,
// so even the smallest hatching stays visible when a space is erased.
export function printPlate(original: Uint8ClampedArray, map: Uint16Array, print: Print, pattern: Ink[], texture?:Uint8Array) {
  const tone=new Uint8Array(print.glass ? 0 : map.length);
  const edges=new Uint8Array(tone.length);
  // Index runs by pane once so a tap visits only changed panes. Bounds
  // also limit the part uploaded from the pixel buffer to the canvas.
  const runs=pattern.map(()=>[] as number[]);
  const leadRuns:number[]=[];
  const width=print.width;
  const bounds=pattern.map(()=>({left:width,top:width,right:0,bottom:0}));
  const parent=pattern.map((_,i)=>i);
  for(const area of print.freeAreas??[])for(const i of area)parent[i]=area[0]!;
  function seam(i:number,j:number){
    if(map[i]===map[j])return 0;
    // Bit 0 is a numbered seam. Bit 1 is a Free Color boundary.
    return parent[map[i]!]===parent[map[j]!] ? 1 : 3;
  }

  for (let i=0;i<map.length;i++) {
    if (map[i]!==map[i-1] || i%width===0) {
      const id=map[i]!, y=Math.floor(i/width);
      let end=i+1;
      while (end<(y+1)*width && map[end]===id)end++;
      if(id===lead)leadRuns.push(i,end);
      else {
        runs[id]!.push(i,end);
        const b=bounds[id]!;
        b.left=Math.min(b.left,i%width);
        b.right=Math.max(b.right,end-y*width);
        b.top=Math.min(b.top,y);
        b.bottom=y+1;
      }
      if(print.glass)i=end-1;
    }
    if(print.glass)continue;
    const j=i*4;
    const light=Math.max(original[j]!,original[j+1]!,original[j+2]!);
    tone[i]=Math.min(255,Math.round(light*1.16));
    edges[i]=(i%print.width ? seam(i,i-1) : 0) | (i>=print.width ? seam(i,i-print.width) : 0);
  }
  const rgb=(hex:string)=>[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16));
  const palette=new Map(print.inks.map(ink=>[ink,rgb(print.palette[ink].hex)]));
  // The secondary rainbow is fainter, still in exactly the same hue.
  // Free Color always uses the player's chosen paint at full strength.
  const muted=new Map(print.glass?.muted?.map(id=>
    [id,palette.get(pattern[id]!)!.map(channel=>channel*.82+34)] as const));
  const paper=print.glass ? [255,255,255] : [255,252,243], glow=[255,218,110];
  let lighting: ReturnType<typeof engravingLight> | undefined;
  let lastNumbered:boolean | undefined;
  let previous: (number[]|null)[]=[];
  let lastOutput: Uint8ClampedArray | undefined;
  function draw(output: Uint8ClampedArray, colors: Paint[], selected: Paint | undefined, numbered:boolean, live:boolean) {
    // The stained glass was re-leaded independently of the source colors.
    // Both modes use the swatch and borrow only the print's light and grain.
    const paints=pattern.map((ink,i)=>{
      const c=colors[i];
      if (numbered && ink===c) {
        if (!print.glass) return null;
        return muted.get(i) ?? palette.get(c)!;
      }
      if (c) return palette.get(c)!;
      return numbered && ink===selected ? glow : paper;
    });
    if(print.glass && !texture)lighting??=glassLight(original,map,pattern.length);
    else if(!numbered && print.freeAreas)lighting??=engravingLight(original,map,pattern);
    // Most taps change just one space. Skip runs that already have
    // the desired pigment in this output buffer.
    const fresh=!live || lastOutput!==output;
    let left=fresh?0:width, top=left, right=fresh?width:0, bottom=right;
    if(fresh)for(let run=0;run<leadRuns.length;run+=2){
      for(let j=leadRuns[run]!*4;j<leadRuns[run+1]!*4;j+=4){
        output[j]=output[j+1]=output[j+2]=0;
        output[j+3]=255;
      }
    }
    for(let id=0;id<paints.length;id++){
      if(!fresh && lastNumbered===numbered && paints[id]===previous[id])continue;
      const b=bounds[id]!;
      left=Math.min(left,b.left);
      right=Math.max(right,b.right);
      top=Math.min(top,b.top);
      bottom=Math.max(bottom,b.bottom);
      const lines=runs[id]!;
      for(let run=0;run<lines.length;run+=2){
        const first=lines[run]!,end=lines[run+1]!;
        const paint=paints[id];
        if (!paint) {
          output.set(original.subarray(first*4,end*4),first*4);
          continue;
        }
        const empty=paint===paper || paint===glow;
        const shaded=!empty && (print.glass || !numbered) && lighting;
        for (let i=first,j=first*4;i<end;i++,j+=4) {
          const light=texture && !empty ? texture[i]!-90 : undefined;
          const strength=light!==undefined ? (255-Math.abs(light))/255 : shaded ? shaded.shade[i]!/255 :
            empty && print.glass ? 1 :
            empty ? (0.25+0.75*tone[i]!/255)*((edges[i]! & (numbered?1:2)) ? .66 : 1) : tone[i]!/255;
          const shine=light!==undefined ? Math.max(0,light) : shaded ? shaded.glint[i]! : 0;
          output[j]=paint[0]!*strength+shine;
          output[j+1]=paint[1]!*strength+shine;
          output[j+2]=paint[2]!*strength+shine;
          output[j+3]=255;
        }
      }
    }
    if(live){
      lastOutput=output;
      lastNumbered=numbered;
      previous=paints;
    }
    if(right>left)return {x:left,y:top,width:right-left,height:bottom-top};
  }

  function render(output:Uint8ClampedArray,colors:Paint[],selected?:Paint,numbered=true) {
    return draw(output,colors,selected,numbered,true);
  }
  // Use the decoded inputs, but never retain an export buffer or disturb
  // the studio's incremental redraw history.
  render.snapshot=(output:Uint8ClampedArray,colors:Paint[],numbered:boolean)=>{
    if(output===lastOutput)throw Error("A snapshot needs its own buffer");
    draw(output,colors,null,numbered,false);
  };
  return render;
}
