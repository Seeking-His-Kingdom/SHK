import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { margin, side, type Scene } from "./colorArt";
import { decodeAreas, printPlate, type Print } from "./engraving";
import type { fit, Paint } from "./colorBook";

type Props = {
  interactive:boolean; numbered:boolean; print:Print; pattern:Scene["pattern"]; colors:Paint[]; selected?:Paint;
  view:typeof fit; hitMap:RefObject<Uint16Array|null>; children:ReactNode;
};

export async function loadPlate(print:Print, pattern:Scene["pattern"], signal:AbortSignal) {
  const image=new Image();
  image.src=print.original;
  const [buffer]=await Promise.all([
    fetch(print.map,{signal}).then(response=>{
      if (!response.ok) throw Error("Unable to load coloring spaces");
      return response.arrayBuffer();
    }),
    image.decode(),
  ]);
  const width=print.width;
  if (image.naturalWidth!==width || image.naturalHeight!==width) throw Error("Incorrect print size");
  const map=decodeAreas(buffer,width,pattern.length);
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=width;
  const ctx=canvas.getContext("2d")!;
  ctx.drawImage(image,0,0);
  const original=ctx.getImageData(0,0,width,width);
  const render=printPlate(original.data,map,print,pattern);
  return {map,render,output:ctx.createImageData(width,width)};
}

// Display the engraving below the same SVG labels, keyboard focus and
// pointer controls as the vector pictures. Panning never repaints the plate.
export function Engraving({interactive,numbered,print,pattern,colors,selected,view,hitMap,children}:Props) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const [attempt,retry]=useState(0);
  const [plate,ready]=useState<Awaited<ReturnType<typeof loadPlate>> | null>();
  useEffect(()=>{
    const controller=new AbortController();
    ready(undefined);
    loadPlate(print,pattern,controller.signal).then(result=>{
      if (controller.signal.aborted) return;
      hitMap.current=result.map;
      ready(result);
    }).catch(()=>{
      if (!controller.signal.aborted) ready(null);
    });
    return ()=>{ controller.abort();hitMap.current=null; };
  },[print,pattern,hitMap,attempt]);

  useEffect(()=>{
    if (!plate || !canvas.current) return;
    plate.render(plate.output.data,colors,selected,numbered);
    canvas.current.getContext("2d")!.putImageData(plate.output,0,0);
  },[plate,colors,selected,numbered]);

  return <span className="bic-engraving">
    {!plate ? <span className="bic-loading" role="status">{plate===null ?
      (interactive ? <button onClick={()=>retry(attempt+1)}>Retry picture</button> : "Preview unavailable") : "Opening picture…"}</span> : <>
      <canvas ref={canvas} width={print.width} height={print.width} aria-hidden="true" style={{
        width:view.zoom*100+"%",left:-(view.x+margin)*view.zoom*100/side+"%",
        top:-(view.y+margin)*view.zoom*100/side+"%",
      }}/>
      {children}
    </>}
  </span>;
}
