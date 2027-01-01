import { useEffect, useMemo, useRef, useState } from "react";
import { ColorPage } from "./ColorPage";
import { ChoicePicker } from "../shared/ChoicePicker";
import { useStudioPlate, type DecodedPlate } from "./EngravedPage";
import { side, type Scene } from "./colorArt";
import type { Drawing } from "./colorBook";
import { fileStem, pictureOutput, templatePdf, whitePaper, type ExportChoice } from "./colorExport";

type Source={scene:Scene; drawing:Drawing; numbered:boolean};
type Options=Source & {choice:ExportChoice};

const choices=[
  {id:"current",label:"My picture",detail:"Your colors so far, without numbers or highlights."},
  {id:"template",label:"Blank template",detail:"Outlines to print or color in another app."},
  {id:"completed",label:"Completed picture",detail:"The full picture in its original colors."},
] as const;
type Files={png:File; pdf?:Blob; svg?:Blob; size:number};
type Preview={files:Files; picture:string; pdf?:string; svg?:string; share:boolean};

async function prepare(scene:Scene,choice:ExportChoice,output:ReturnType<typeof pictureOutput>,
  plate:DecodedPlate|undefined,vector:SVGSVGElement|null,signal:AbortSignal):Promise<Files> {
  // Skip a discarded mount before allocating a full-size copy.
  await Promise.resolve();
  signal.throwIfAborted();
  const template=output.outline;
  const size=scene.engraving?.width ?? side*3;
  const canvas=typeof OffscreenCanvas!=="undefined" && typeof OffscreenCanvas.prototype.convertToBlob==="function"
    ? new OffscreenCanvas(size,size) : document.createElement("canvas");
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable");
  let svg:Blob|undefined;
  let outlines:Uint8ClampedArray|undefined;
  if (scene.engraving) {
    if(!plate)throw Error("The artwork is still loading");
    const pixels=ctx.createImageData(size,size);
    plate.render.snapshot(pixels.data,output.colors,output.numbered);
    if(template) {
      whitePaper(pixels.data);
      outlines=pixels.data;
    }
    ctx.putImageData(pixels,0,0);
    if(template && scene.engraving.outline) {
      // Keep the printable and raster templates available if the separate
      // vector download is interrupted.
      try {
        const response=await fetch(scene.engraving.outline,{signal});
        if(response.ok)svg=new Blob([await response.arrayBuffer()],{type:"image/svg+xml"});
      } catch { signal.throwIfAborted(); }
    }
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
  signal.throwIfAborted();
  const blob="convertToBlob" in canvas ? await canvas.convertToBlob({type:"image/png"}) :
    await new Promise<Blob>((resolve,reject)=>canvas.toBlob(data=>data ? resolve(data) : reject(Error("PNG unavailable")),"image/png"));
  signal.throwIfAborted();
  const png=new File([blob],fileStem(scene.title,choice)+".png",{type:blob.type});
  const pdf=template ? await templatePdf(outlines ?? ctx.getImageData(0,0,size,size).data,size) : undefined;
  signal.throwIfAborted();
  return {png,pdf,svg,size};
}

function DownloadPreview({scene,drawing,numbered,choice,plate,quick}:Options & {plate?:DecodedPlate; quick?:boolean}) {
  const output=useMemo(()=>pictureOutput(scene,choice,drawing.colors,numbered),[scene,choice,drawing.colors,numbered]);
  const description=choices.find(option=>option.id===choice)!;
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
    prepare(scene,choice,output,plate,vector.current?.querySelector("svg")??null,signal).then(files=>{
      if(signal.aborted) return;
      let share=false;
      try { share=!!navigator.share && !!navigator.canShare?.({files:[files.png]}); }
      catch { /* Downloads still work if the device restricts sharing. */ }
      setResult({files,share,picture:link(files.png),pdf:files.pdf && link(files.pdf),svg:files.svg && link(files.svg)});
    }).catch(()=>{ if(!signal.aborted) setResult(null); });
    return ()=>{controller.abort();urls.forEach(url=>URL.revokeObjectURL(url));};
  },[scene,choice,output,plate,attempt]);

  async function share(png: File) {
    setError("");
    try { await navigator.share({files:[png]}); }
    catch (e) {
      if (!(e instanceof DOMException && e.name==="AbortError")) setError("Sharing is unavailable. Try Download PNG.");
    }
  }

  const source=!scene.engraving && !result && <div ref={vector} hidden>
      <ColorPage purpose="export" scene={scene} {...output}/>
    </div>;
  const download=result && <a download={result.files.png.name} href={result.picture}>Download PNG</a>;
  const send=result?.share && <button onClick={()=>share(result.files.png)}>Share image</button>;
  const retryButton=<button onClick={()=>{setResult(undefined);retry(attempt+1);}}>Try again</button>;
  if(quick)return <>
    {source}
    {result ? <>{download}{send}</> : result===null ? retryButton : <button disabled>Preparing PNG…</button>}
    {(error || result===null) && <span role="status">{error || "Couldn’t prepare the image."}</span>}
  </>;

  const stem=fileStem(scene.title,choice);
  return <>
    {source}
    <div className="bic-preview" aria-busy={result===undefined}>
    {result ? <>
      <img src={result.picture} alt={scene.title+" · "+description.label}/>
      <p>{description.detail}</p>
      <div className="bic-formats">
        {download}
        {result.pdf && <a download={stem+".pdf"} href={result.pdf} title="Download printable PDF">PDF</a>}
        {result.svg && <a download={stem+".svg"} href={result.svg} title="Download vector outlines">SVG</a>}
      </div>
      {send}
      <span role="status">{error || result.files.size+" × "+result.files.size+" pixels"}</span>
    </> : result===null ? <>
      <p role="alert">Couldn’t prepare this picture. Your drawing is unchanged.</p>
      {retryButton}
    </> : <p role="status">Preparing picture…</p>}
    </div>
  </>;
}

// Prepare only the player's own PNG so a tap can open the device share sheet immediately.
export function FinishedPictureExport(props:Source) {
  const studio=useStudioPlate();
  if(props.scene.engraving && !studio?.plate)return studio?.plate===null
    ? <button onClick={studio.retry}>Retry picture</button> : <button disabled>Opening picture…</button>;
  return <DownloadPreview {...props} choice="current" plate={studio?.plate ?? undefined} quick/>;
}

export function PictureExport(props:Source) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [choice,select]=useState<ExportChoice|null>(null);
  const studio=useStudioPlate();
  const painted=props.drawing.colors.some(Boolean);
  return <>
    <button className="bic-export-trigger" aria-haspopup="dialog" onClick={()=>{
      select(painted ? "current" : "template");
      dialog.current?.showModal();
    }} aria-label="Export" title="Export">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>
      </svg><span>Export</span>
    </button>
    <dialog ref={dialog} className="bic-export" aria-label="Export picture" onClose={()=>select(null)}>
      <header><h2>Export picture</h2><button aria-label="Close export" onClick={()=>dialog.current?.close()}>×</button></header>
      {choice && <>
        <ChoicePicker label="What to export" choices={choices} value={choice}
          onChange={id=>select(id as ExportChoice)}/>
        {props.scene.engraving && !studio?.plate ?
          <div className="bic-preview" role="status">
            {studio?.plate===null ? <button onClick={studio.retry}>Retry picture</button> : "Opening picture…"}
          </div> :
          <DownloadPreview key={choice} {...props} choice={choice} plate={studio?.plate ?? undefined}/>}
      </>}
    </dialog>
  </>;
}
