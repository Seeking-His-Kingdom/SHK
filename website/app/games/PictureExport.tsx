import { useEffect, useRef, useState } from "react";
import { ColorPage } from "./ColorPage";
import { loadPlate } from "./EngravedPage";
import { side, type Scene } from "./colorArt";
import type { Drawing } from "./colorBook";
import { fileStem, templatePdf, whitePaper } from "./colorExport";

type Source={scene:Scene; drawing:Drawing; numbered:boolean};
type Options=Source & {template:boolean};
type Files={png:File; pdf?:Blob; svg?:Blob; size:number};
type Preview={files:Files; picture:string; pdf?:string; svg?:string; share:boolean};

async function prepare({scene,drawing,numbered,template}:Options, vector:SVGSVGElement|null, signal:AbortSignal):Promise<Files> {
  const size=scene.engraving?.width ?? side*3;
  const canvas=typeof OffscreenCanvas!=="undefined" && typeof OffscreenCanvas.prototype.convertToBlob==="function"
    ? new OffscreenCanvas(size,size) : document.createElement("canvas");
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable");
  let svg:Blob|undefined;
  if (scene.engraving) {
    // Never copy the zoomed view, selection tint or the SVG number layer.
    const plate=await loadPlate(scene.engraving,scene.pattern,signal);
    signal.throwIfAborted();
    const pixels=plate.output;
    plate.render(pixels.data,template ? scene.pattern.map(()=>null) : drawing.colors,null,!template && numbered);
    if(template) whitePaper(pixels.data);
    ctx.putImageData(pixels,0,0);
  } else {
    if(!vector) throw Error("No vector picture");
    const copy=vector.cloneNode(true) as SVGSVGElement;
    copy.setAttribute("width",String(size));
    copy.setAttribute("height",String(size));
    copy.removeAttribute("aria-hidden");
    copy.removeAttribute("class");
    const source=new Blob([new XMLSerializer().serializeToString(copy)],{type:"image/svg+xml"});
    if(template) svg=source;
    const url=URL.createObjectURL(source);
    try {
      const image=new Image();
      image.src=url;
      await image.decode();
      signal.throwIfAborted();
      ctx.fillStyle="#fff";
      ctx.fillRect(0,0,size,size);
      ctx.drawImage(image,0,0);
    } finally { URL.revokeObjectURL(url); }
  }
  const blob="convertToBlob" in canvas ? await canvas.convertToBlob({type:"image/png"}) :
    await new Promise<Blob>((resolve,reject)=>canvas.toBlob(data=>data ? resolve(data) : reject(Error("PNG unavailable")),"image/png"));
  signal.throwIfAborted();
  const png=new File([blob],fileStem(scene.title,template)+".png",{type:blob.type});
  const pdf=template ? await templatePdf(ctx.getImageData(0,0,size,size).data,size) : undefined;
  return {png,pdf,svg,size};
}

function DownloadPreview(props:Options) {
  const {scene,drawing,numbered,template}=props;
  const vector=useRef<HTMLDivElement>(null);
  const [result,setResult]=useState<Preview|null>();
  const [error,setError]=useState("");
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    const {signal}=controller;
    const urls:string[]=[];
    function link(blob:Blob) {
      const url=URL.createObjectURL(blob);
      urls.push(url);
      return url;
    }
    prepare({scene,drawing,numbered,template},vector.current?.querySelector("svg")??null,signal).then(files=>{
      if(signal.aborted) return;
      let share=false;
      try { share=!!navigator.share && !!navigator.canShare?.({files:[files.png]}); }
      catch { /* Downloads still work if the device restricts sharing. */ }
      setResult({files,share,picture:link(files.png),pdf:files.pdf && link(files.pdf),svg:files.svg && link(files.svg)});
    }).catch(()=>{ if(!signal.aborted) setResult(null); });
    return ()=>{controller.abort();urls.forEach(url=>URL.revokeObjectURL(url));};
  },[scene,drawing,numbered,template,attempt]);

  async function share(png: File) {
    setError("");
    try { await navigator.share({files:[png]}); }
    catch (e) {
      if (!(e instanceof DOMException && e.name==="AbortError")) setError("Sharing is unavailable. Try Download PNG.");
    }
  }

  const stem=fileStem(scene.title,template);
  return <>
    {!scene.engraving && !result && <div ref={vector} hidden>
      <ColorPage scene={scene} colors={drawing.colors} outline={template}/>
    </div>}
    <div className="bic-preview" aria-busy={result===undefined}>
    {result ? <>
      <img src={result.picture} alt={scene.title+(template ? " blank coloring page" : " with your colors")}/>
      <p>{template ? "Blank outlines for coloring in another app or on paper." : "Your whole picture without numbers or highlights."}</p>
      <div className="bic-formats">
        <a download={result.files.png.name} href={result.picture}>Download PNG</a>
        {result.pdf && <a download={stem+".pdf"} href={result.pdf} title="Download printable PDF">PDF</a>}
        {result.svg && <a download={stem+".svg"} href={result.svg} title="Download vector outlines">SVG</a>}
      </div>
      {result.share && <button onClick={()=>share(result.files.png)}>Share image</button>}
      <span role="status">{error || result.files.size+" × "+result.files.size+" pixels"}</span>
    </> : result===null ? <>
      <p role="alert">Couldn’t prepare this picture. Your drawing is unchanged.</p>
      <button onClick={()=>{setResult(undefined);retry(attempt+1);}}>Try again</button>
    </> : <p role="status">Preparing picture…</p>}
    </div>
  </>;
}

export function PictureExport(props:Source) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [template,select]=useState<boolean|null>(null);
  const painted=props.drawing.colors.some(Boolean);
  return <>
    <button className="bic-export-trigger" aria-haspopup="dialog" onClick={()=>{
      select(!painted);
      dialog.current?.showModal();
    }}>Export</button>
    <dialog ref={dialog} className="bic-export" aria-label="Export picture" onClose={()=>select(null)}>
      <header><h2>Export picture</h2><button aria-label="Close export" onClick={()=>dialog.current?.close()}>×</button></header>
      <div role="group" aria-label="What to export">
        <button disabled={!painted} aria-pressed={template===false} onClick={()=>select(false)}>My picture</button>
        <button aria-pressed={template===true} onClick={()=>select(true)}>Blank template</button>
      </div>
      {template!==null && <DownloadPreview key={String(template)} {...props} template={template}/>}
    </dialog>
  </>;
}
