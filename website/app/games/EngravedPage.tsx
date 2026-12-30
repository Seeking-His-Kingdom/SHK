import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { margin, side, type Scene } from "./colorArt";
import { decodeAreas, printPlate, type Print } from "./engraving";
import type { pictureFrame, Paint } from "./colorBook";

type Props = {
  interactive:boolean; numbered:boolean; print:Print; pattern:Scene["pattern"]; colors:Paint[]; selected?:Paint;
  view:ReturnType<typeof pictureFrame>; hitMap:RefObject<Uint16Array|null>; children:ReactNode;
};

async function loadBytes(url:string,signal:AbortSignal,compressed=false) {
  const response=await fetch(url,{signal});
  if(!response.ok || !response.body)throw Error("Picture unavailable");
  if(!compressed)return response.arrayBuffer();
  return new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

async function loadPlate(print:Print,pattern:Scene["pattern"],signal:AbortSignal) {
  // A discarded mount (including development Strict Mode) must not start downloads.
  await Promise.resolve();
  signal.throwIfAborted();
  const {width,glass}=print;
  const areas=loadBytes(print.map,signal);
  if(glass && typeof DecompressionStream!=="undefined"){
    const [buffer,bytes]=await Promise.all([areas,loadBytes(glass.texture,signal,true)]);
    if(bytes.byteLength!==width*width)throw Error("Incorrect glass texture size");
    const map=decodeAreas(buffer,width,pattern.length,true);
    const render=printPlate(new Uint8ClampedArray(),map,print,pattern,new Uint8Array(bytes));
    return {map,render,output:new ImageData(width,width)};
  }

  const image=new Image();
  const abort=()=>image.removeAttribute("src");
  signal.addEventListener("abort",abort,{once:true});
  image.src=print.original;
  const [buffer]=await Promise.all([areas,image.decode()]).finally(()=>signal.removeEventListener("abort",abort));
  if (image.naturalWidth!==width || image.naturalHeight!==width) throw Error("Incorrect print size");
  const map=decodeAreas(buffer,width,pattern.length,!!print.glass);
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=width;
  const ctx=canvas.getContext("2d")!;
  ctx.drawImage(image,0,0);
  const original=ctx.getImageData(0,0,width,width);
  const render=printPlate(original.data,map,print,pattern);
  return {map,render,output:ctx.createImageData(width,width)};
}

export type DecodedPlate=Awaited<ReturnType<typeof loadPlate>>;

function usePlate(print:Print|undefined,pattern:Scene["pattern"]) {
  const [attempt,retry]=useState(0);
  const [plate,ready]=useState<DecodedPlate | null>();
  useEffect(()=>{
    if(!print)return;
    const controller=new AbortController();
    ready(undefined);
    loadPlate(print,pattern,controller.signal).then(result=>{
      if(!controller.signal.aborted)ready(result);
    }).catch(()=>{
      if(!controller.signal.aborted)ready(null);
    });
    return ()=>controller.abort();
  },[print,pattern,attempt]);
  return {plate,retry:()=>retry(attempt+1)};
}

// One open picture owns the decoded artwork. The studio below it still
// remounts for each mode so drawing state and undo never cross between them.
const ActivePlate=createContext<ReturnType<typeof usePlate>|null>(null);
export function useStudioPlate() {
  return useContext(ActivePlate);
}

export function StudioPlate({scene,children}:{scene:Scene;children:ReactNode}) {
  const value=usePlate(scene.engraving,scene.pattern);
  return <ActivePlate.Provider value={value}>{children}</ActivePlate.Provider>;
}

// A standalone gallery preview owns its own canvas and releases it on close.
export function Engraving({interactive,numbered,print,pattern,colors,selected,view,hitMap,children}:Props) {
  const active=useStudioPlate();
  const preview=usePlate(active ? undefined : print,pattern);
  const {plate,retry}=active ?? preview;
  const canvas=useRef<HTMLCanvasElement>(null);
  const painted=useRef<HTMLCanvasElement|null>(null);
  useEffect(()=>{
    hitMap.current=plate?.map ?? null;
    return ()=>{hitMap.current=null;};
  },[plate,hitMap]);

  useEffect(()=>{
    const element=canvas.current;
    if(!plate || !element)return;
    const dirty=plate.render(plate.output.data,colors,selected,numbered);
    // A new canvas also needs the unchanged black leading around the panes.
    if(painted.current!==element){
      element.getContext("2d")!.putImageData(plate.output,0,0);
      painted.current=element;
    }else if(dirty){
      element.getContext("2d")!.putImageData(plate.output,0,0,dirty.x,dirty.y,dirty.width,dirty.height);
    }
  },[plate,colors,selected,numbered]);

  return <span className="bic-engraving">
    {!plate ? <span className="bic-loading" role="status">{plate===null ?
      (interactive ? <button onClick={retry}>Retry picture</button> : "Preview unavailable") : "Opening picture…"}</span> : <>
      <canvas ref={canvas} width={print.width} height={print.width} aria-hidden="true" style={{
        width:side*100/view.width+"%",left:-(view.x+margin)*100/view.width+"%",
        top:-(view.y+margin)*100/view.height+"%",
      }}/>
      {children}
    </>}
  </span>;
}
