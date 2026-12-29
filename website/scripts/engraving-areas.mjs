// Offline authoring only. A guide can keep a walk inside the intended
// material even where a short break in the ink connects neighboring shapes.
import { Buffer } from "node:buffer";

// Multi-source shortest paths. Moving across a heavy printed contour costs
// more than following it. The four-neighbor walk guarantees that every
// pixel of an area can reach its own seed without crossing a different area.
export function partition(image, width, seeds, options={}) {
  const size=width*width;
  const ids=new Uint16Array(size), dist=new Float64Array(size).fill(Infinity);
  const around=new Uint8Array(size*3);
  // Recover nearby pigment between strokes to favor following the underlying color.
  for(let i=0;i<size;i++){
    for(let channel=0;channel<3;channel++){
      let sum=0, total=0;
      for(let row=-2;row<=2;row++){
        for(let col=-2;col<=2;col++){
          const j=3*(i+col+row*width);
          if(j<0 || j>=size*3 || (i%width)+col<0 || (i%width)+col>=width)continue;
          const w=Math.max(image[j],image[j+1],image[j+2]);
          sum+=w*w*image[j+channel];
          total+=w*w;
        }
      }
      around[3*i+channel]=Math.round(sum/Math.max(1,total));
    }
  }
  const cost=new Float32Array(size), ink=new Float32Array(size);
  for(let i=0; i<size; i++){
    const bright=Math.max(image[i*3],image[i*3+1],image[i*3+2]);
    ink[i]=Math.max(0,1-bright/195);
  }
  for(let i=0;i<size;i++){
    const v=ink[i], heavy=Math.min(v,Math.max(
      i%width && i%width!==width-1 ? Math.min(ink[i-1],ink[i+1]) : 0,
      Math.min(ink[i-width]??0,ink[i+width]??0)));
    cost[i]=1+4*v*v+160*heavy**3;
  }
  const {guide, radius=7, edgeWeight=.00016, colorWeight=.10}=options;
  const penalty=options.penalty?.(around);
  // Indexed min heap, with at most one entry for each frontier pixel.
  const heap=new Uint32Array(size+1), pos=new Uint32Array(size);
  let count=0;
  function put(n,i){ heap[n]=i; pos[i]=n; }
  function visit(i,area,d) {
    if(d>=dist[i]) return;
    dist[i]=d;
    ids[i]=area;
    let n=pos[i]||++count;
    while(n>1 && dist[heap[n>>1]]>d) {
      put(n,heap[n>>1]);
      n>>=1;
    }
    put(n,i);
  }
  seeds.forEach(([,x,y,object],i)=>{
    const j=y*width+x;
    if(guide && guide[j]!==object)throw Error("Label outside object "+i);
    // Start just beyond any dark hatch that runs through a number.
    for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
      const n=j+dy*width+dx;
      if(dx*dx+dy*dy<=radius*radius && (!guide || guide[n]===object))visit(n,i,0);
    }
  });
  function expand(i,j) {
    if(dist[j]<=dist[i]) return;
    const a=i*3,b=j*3;
    const edge=Math.max(Math.abs(image[a]-image[b]),Math.abs(image[a+1]-image[b+1]),Math.abs(image[a+2]-image[b+2]));
    const diff=Math.max(Math.abs(around[a]-around[b]),Math.abs(around[a+1]-around[b+1]),Math.abs(around[a+2]-around[b+2]));
    const stray=penalty ? penalty(j,ids[i]) : 0;
    visit(j,ids[i],dist[i]+cost[i]+cost[j]+edge*edge*edgeWeight+diff**2*colorWeight+stray);
  }
  while(count){
    const i=heap[1],last=heap[count--];
    pos[i]=0;
    if(count){
      let n=1;
      while(2*n<=count){
        let c=2*n;
        if(c<count && dist[heap[c+1]]<dist[heap[c]])c++;
        if(dist[last]<=dist[heap[c]])break;
        put(n,heap[c]);
        n=c;
      }
      put(n,last);
    }
    if(i%width)expand(i,i-1);
    if((i+1)%width)expand(i,i+1);
    if(i>=width)expand(i,i-width);
    if(i<size-width)expand(i,i+width);
  }
  return ids;
}

export function encode(ids){
  const words=[];
  for(let i=0;i<ids.length;){
    const start=i,area=ids[i++];
    while(ids[i]===area && i-start<65535)i++;
    words.push(area,i-start);
  }
  const file=Buffer.alloc(words.length*2);
  words.forEach((w,i)=>file.writeUInt16LE(w,i*2));
  return file;
}
