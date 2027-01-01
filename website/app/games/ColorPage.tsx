import { memo, useId, useRef, useState, type PointerEvent } from "react";
import { margin, swatch, side, type Scene } from "./colorArt";
import { lineStyle } from "./colorExport";
import { Engraving } from "./EngravedPage";
import { hitArea } from "./engraving";
import { fit, focus, numberMarkers, pagePalette, pictureFrame, pinchPicture, type Paint } from "./colorBook";

type Props = {
  purpose: "play" | "cover" | "preview" | "export";
  scene: Scene;
  colors: Paint[];
  numbered?: boolean;
  outline?: boolean;
  ink?: Paint;
  paint?: (index: number) => void;
  aspect?: number;
  view?: typeof fit;
  setView?: (view: typeof fit) => void;
};

function number(scene: Scene, i: number) {
  return pagePalette(scene,"number").indexOf(scene.pattern[i]!)+1;
}

const NumberBadge=memo(function NumberBadge({scene,i,transform,selected}:{scene:Scene; i:number; transform:string; selected:boolean}) {
  return <g transform={transform} data-field={i}
    className={scene.engraving ? (selected ? "bic-target" : "bic-number") : undefined}>
    <circle r="10" fill={selected ? "#232945" : "#fffdf6"}/>
    <text y="5" textAnchor="middle" fontWeight="700" fontFamily="system-ui" fontSize="14"
      fill={selected ? "#fff" : "#242940"}>{number(scene,i)}</text>
  </g>;
});

// Fine, scattered strands make the paper visible at larger zoom levels.
function fibers(offset: number) {
  let lines = "";
  for (let i=0; i<112; i++) {
    const angle=i*2.4;
    const x=(i*31.77+offset)%128, y=(i*i*1.33+offset)%128;
    const dx=Math.cos(angle)*(i%5+1), dy=Math.sin(angle)*(i%4+1);
    lines+="M"+x.toFixed(1)+" "+y.toFixed(1)+"q"+dx.toFixed(1)+" "+(dy*.6).toFixed(1)+" "+
      (dx*1.5).toFixed(1)+" "+(dy*1.6+.3).toFixed(1);
  }
  return lines;
}
const paleFibers=fibers(1), darkFibers=fibers(42);

// A tiled grain sits below the number markers. The painted path itself is
// the only interactive part of each cut, even along narrow overlapping edges.
function PaperGrain({ id }: { id: string }) {
  return <>
    <defs>
      <filter id={id+"-grain"} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".58 .86" numOctaves="3" stitchTiles="stitch"/>
        <feColorMatrix values="3 0 0 0 -1  3 0 0 0 -1  3 0 0 0 -1  0 0 0 0 1"/>
      </filter>
      <pattern id={id+"-paper"} width="128" height="128" patternUnits="userSpaceOnUse">
        <rect width="128" height="128" filter={"url(#"+id+"-grain)"} />
        <g fill="none" strokeWidth=".6" strokeLinecap="round">
          <path d={paleFibers} stroke="white"/>
          <path d={darkFibers} stroke="black"/>
        </g>
      </pattern>
    </defs>
    <rect x="-36" y="-36" width={side} height={side} fill={"url(#"+id+"-paper)"}
      style={{mixBlendMode:"overlay"}} opacity=".13" pointerEvents="none"/>
  </>;
}

type Contact = { clientX:number; clientY:number };
function measurePinch(a:Contact,b:Contact,box:DOMRect) {
  const size=Math.min(box.width,box.height);
  return {
    x:((a.clientX+b.clientX-box.width)/2-box.left)/size,
    y:((a.clientY+b.clientY-box.height)/2-box.top)/size,
    distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),
  };
}

// Leave one-finger page scrolling at fit. During a pinch or a zoomed pan,
// prevent a browser fling from swallowing the next tap on the controls.
function containGesture(element:SVGSVGElement|null) {
  if (!element) return;
  const contain=(event:TouchEvent)=>{
    if (event.cancelable && (event.touches.length>1 || element.hasAttribute("data-zoomed"))) event.preventDefault();
  };
  element.addEventListener("touchmove",contain,{passive:false});
  return ()=>element.removeEventListener("touchmove",contain);
}

export function ColorPage({ purpose, scene, colors, numbered, outline, ink, paint, view:camera=fit, aspect=1, setView }: Props) {
  const id = useId();
  const hitMap=useRef<Uint16Array|null>(null);
  const [cursor,setCursor] = useState<number | null>(null);
  const view=pictureFrame(camera,aspect);
  const [panning,setPanning]=useState(false);
  const drag = useRef<{ id: number; index: number; x: number; y: number; start: typeof view; moved: boolean } | null>(null);
  const contacts=useRef(new Map<number,Contact>());
  const pinch=useRef<{ box:DOMRect; start:ReturnType<typeof measurePinch>; camera:typeof fit }|null>(null);
  const labels = scene.labels;
  const freeAreas=numbered ? undefined : scene.engraving?.freeAreas;
  const stops=freeAreas?.map(group=>group[0]!) ?? null;
  const stopCount=stops?.length ?? labels.length;
  const targetAt=(stop:number)=>stops?.[stop] ?? stop;
  const interactive = !!setView;

  function start(event: PointerEvent<SVGSVGElement>) {
    if (!interactive || event.button !== 0) return;
    if (event.pointerType==="touch") {
      const points=contacts.current;
      if (points.size>=2) return;
      points.set(event.pointerId,event.nativeEvent);
      if (points.size===2) {
        event.currentTarget.setPointerCapture(event.pointerId);
        const [a,b]=points.values();
        const box=event.currentTarget.getBoundingClientRect();
        pinch.current={box,start:measurePinch(a!,b!,box),camera};
        drag.current=null;
        setPanning(true);
        return;
      }
    }
    if (!event.isPrimary || pinch.current) return;
    let index = Number((event.target as Element).closest("[data-field]")?.getAttribute("data-field") ?? -1);
    if (index<0 && scene.engraving && hitMap.current) {
      const bounds=event.currentTarget.getBoundingClientRect();
      const u=(view.x+margin+(event.clientX-bounds.left)*view.width/bounds.width)/side;
      const v=(view.y+margin+(event.clientY-bounds.top)*view.height/bounds.height)/side;
      index=hitArea(hitMap.current,scene.engraving.width,u,v);
    }
    drag.current = { id:event.pointerId, index, x:event.clientX, y:event.clientY, start:view, moved:false };
    event.currentTarget.setPointerCapture(event.pointerId);
    setCursor(null);
  }
  function move(event: PointerEvent<SVGSVGElement>) {
    const points=contacts.current;
    if (points.has(event.pointerId)) {
      points.set(event.pointerId,event.nativeEvent);
      if (pinch.current) {
        const [a,b]=points.values();
        const {box,start,camera}=pinch.current;
        setView?.(pinchPicture(scene,camera,aspect,start,measurePinch(a!,b!,box)));
        return;
      }
    }
    const handle = drag.current;
    if (!handle || event.pointerId !== handle.id) return;
    const dx=event.clientX-handle.x, dy=event.clientY-handle.y;
    if (!handle.moved && Math.hypot(dx,dy)<6) return;
    if (!handle.moved && view.zoom>1) setPanning(true);
    handle.moved=true;
    if (view.zoom===1) return;
    const {x,y,width,height}=handle.start;
    const units=width/event.currentTarget.getBoundingClientRect().width;
    setView?.(focus(x+width/2-dx*units,y+height/2-dy*units,view.zoom));
  }
  function cancel(event:PointerEvent<SVGSVGElement>) {
    if (contacts.current.delete(event.pointerId)) pinch.current=null;
    else if (drag.current?.id!==event.pointerId) return;
    drag.current=null;
    setPanning(false);
  }
  function end(event: PointerEvent<SVGSVGElement>) {
    const handle = drag.current;
    cancel(event);
    if (handle?.id===event.pointerId && !handle.moved && handle.index>=0) paint?.(handle.index);
  }
  function describe(stop: number) {
    const i=targetAt(stop);
    const target = numbered ? ", number "+number(scene,i) : "";
    return "Area "+(stop+1)+" of "+stopCount+target+", "+(colors[i] ? swatch(scene,colors[i]).name : "unpainted");
  }
  function step(direction: number) {
    const first = cursor ?? (direction > 0 ? -1 : stopCount);
    const stop = (first+direction+stopCount) % stopCount;
    const i=targetAt(stop);
    setCursor(stop);
    if (view.zoom > 1) setView?.(focus(labels[i]![0]!,labels[i]![1]!,view.zoom));
  }
  const print=scene.engraving;
  // A complete engraving already exists as a native-size image. Glass
  // uses the numbered pigments and texture even in the zoomable preview.
  const original = purpose==="preview" && print && !print.glass;
  const showTargets=purpose==="play" && numbered;
  const artwork=<svg className="bic-art" style={scene.paper ? {isolation:"isolate"} : undefined} viewBox={[view.x,view.y,view.width,view.height].join(" ")} aria-hidden={!interactive}
      ref={interactive ? containGesture : undefined} tabIndex={paint ? 0 : undefined} role={paint ? "group" : "img"}
      aria-label={scene.title+(paint ? (scene.title.endsWith("?") ? " " : ". ")+"Arrow keys move between areas. Enter paints." : "")}
      data-zoomed={view.zoom>1 || undefined} data-panning={panning || undefined}
      onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} onLostPointerCapture={cancel}
      onBlur={()=>setCursor(null)}
      onKeyDown={event=>{
        if (!paint) return;
        if (event.key==="ArrowRight" || event.key==="ArrowDown") step(1);
        else if (event.key==="ArrowLeft" || event.key==="ArrowUp") step(-1);
        else if (event.key==="Enter" || event.key===" ") {
          if (cursor===null) step(1);
          else paint(targetAt(cursor));
        } else return;
        event.preventDefault();
      }}>
      {original && <image href={print.original} x={-margin} y={-margin} width={side} height={side} pointerEvents="none"/>}
      {!print && <>
        {!outline && <defs>
          <linearGradient id={id} x1="10%" y1="0%" x2="90%" y2="100%">
            <stop stopColor="#fff6cc" stopOpacity=".24"/>
            <stop offset=".54" stopColor="#fff" stopOpacity="0"/>
            <stop offset="1" stopColor="#1d0d39" stopOpacity=".2"/>
          </linearGradient>
        </defs>}
        <g strokeLinecap="round" strokeLinejoin="round">
          {scene.layers.map(({d,area,at,fill,stroke,weight},i)=>{
            const painted=area===undefined ? null : colors[area];
            const match=showTargets && area!==undefined && !painted && ink===scene.pattern[area];
            const base=painted ? swatch(scene,painted).hex : match ? "#ffe598" : "#fffcf4";
            const transform=at ? "translate("+at[0]+" "+at[1]+") rotate("+(at[2]??0)+") scale("+(at[3]??1)+")" : undefined;
            if (outline) return <path key={i} d={d} transform={transform} {...lineStyle(scene.layers[i]!,!!scene.paper)}/>;
            if (scene.paper && area!==undefined) {
              return <g key={i} transform={transform}>
                <g pointerEvents="none" opacity={painted ? 1 : .48} fill="none" stroke="#210f19" transform="translate(-1 2.8)">
                  <path d={d} strokeWidth="5" opacity=".09"/>
                  <path d={d} strokeWidth="2.5" opacity=".16"/>
                </g>
                <path d={d} transform="translate(-.5 1.25)" pointerEvents="none" fill="#301621" opacity={painted ? .38 : .2}/>
                <path d={d} data-field={area} fill={base} stroke={painted ? "#fff7d259" : "#625451"}
                  strokeWidth={painted ? .68 : 1.2}/>
              </g>;
            }
            return <path key={i} d={d} transform={transform} data-field={area}
              pointerEvents={area===undefined ? "none" : "visiblePainted"}
              stroke={stroke??"#222439"} strokeWidth={weight} fill={area===undefined ? fill??"none" : base}/>;
          })}
        </g>
        {!outline && <rect x="-36" y="-36" width={side} height={side} fill={"url(#"+id+")"} pointerEvents="none"/>}
        {!outline && scene.paper && <PaperGrain id={id}/>}
      </>}
      {showTargets && numberMarkers(scene,colors,ink,view).map(({i,x,y,scale})=>
        <NumberBadge key={i} i={i} scene={scene} transform={"translate("+x+" "+y+") scale("+scale+")"} selected={ink===scene.pattern[i]}/>
      )}
      {paint && cursor!==null && <circle cx={labels[targetAt(cursor)]![0]} cy={labels[targetAt(cursor)]![1]} r="11"
        fill="none" stroke="#e52254" strokeWidth="4" pointerEvents="none"/>}
    </svg>;
  return <>
    {print && !original ? <Engraving print={print} pattern={scene.pattern} colors={colors} selected={showTargets?ink:null} numbered={!!numbered}
      hitMap={hitMap} view={view} interactive={interactive}>{artwork}</Engraving> : artwork}
    {paint && <span className="bic-reader" aria-live="polite">{cursor!==null ? describe(cursor) : ""}</span>}
  </>;
}
