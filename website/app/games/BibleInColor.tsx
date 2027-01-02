import { withGameSession } from "./GameRoute";
import { useGameProgress } from "./useGameSession";
import { noah } from "./noahArt";
import { reviewGames } from "./reviewGames";
import { useMemo, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { CompactCards } from "./CompactCards";
import { NavigationIcon } from "../shared/NavigationIcon";
import { useNavigate } from "react-router";
import { colorAddress, colorLocation } from "./colorAddress";
import type { Picture } from "./colorCard";
import { SeeScripture } from "../shared/SeeScripture";
import { ShareLinkButton } from "../shared/ShareLinkButton";
import { usePreviewLocation } from "../shared/site-map/current";
import { GamePage, GameTool, useCompactGameSettings, useGameExpanded } from "./GamePage";
import { previews } from "./previews";
import { relatedGames } from "./relatedGames";
import { PiecesCover, WindowCover } from "./GlassCovers";
import { completedPicture } from "./colorExport";
import { FinishedPictureExport, PictureExport } from "./PictureExport";
import { ColorPage } from "./ColorPage";
import { StudioPlate } from "./EngravedPage";
import { swatch, side, type Ink, type Scene } from "./colorArt";
import {
  blank, collections as released, color, fillZoom, fit, focus, nextInk, pageKey, pagePalette, paintProgress, pictureProgress, pictureTotals, restore, stepInk, swatchText, undo, zoomLimit, zoomPicture,
  type Collection, type Drawing, type Mode, type Page, type Paint, type PictureStatus as Status,
} from "./colorBook";
import "./bible-color.css";

const collections=reviewGames ? [...released,noah] : released;
const parent = { title:"Miscellaneous Games", to:"/games/miscellaneous" };
const game = previews.color;
const covers = { [previews.light.id]: <WindowCover/>, [previews.pieces.id]: <PiecesCover/> };
const related = relatedGames.color.map(item => ({ ...item, artwork: covers[item.id] }));
const modes = { free:"Free Color", number:"Color by Number" };

const layoutKey="shk.bible-in-color.layout";

type ModeProps = { mode: Mode; switchMode: (value:Mode)=>void };

function ModeSwitch({mode,switchMode}: ModeProps) {
  const numbered=mode==="number";
  return (
    <div className="bic-switch" data-mode={mode} role="group" aria-label="Coloring mode">
      <button aria-label={modes.free} title={modes.free} aria-pressed={!numbered} onClick={()=>switchMode("free")}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9.5 14.5C12 10 19 2 21 3s-4 10-9 14M11.8 17c-.4 4.4-5.5 5.5-10 4 3-1.4 1.5-6.8 7.7-6.5Z"/>
        </svg><span>Free Color</span>
      </button>
      <button aria-label={modes.number} title={modes.number} aria-pressed={numbered} onClick={()=>switchMode("number")}>
        <b aria-hidden="true">123</b><span>Color by Number</span>
      </button>
    </div>
  );
}

function BookTools({mode,switchMode,compact,toggleCompact,back,picture}: ModeProps & {
  compact: boolean; toggleCompact: ()=>void; back?: ()=>void; picture: boolean;
}) {
  const expanded=useGameExpanded();
  // An open full-screen picture supplies its own toolbar, including the mode switch.
  if(expanded && picture)return null;
  return <GameTool>
    <div className="bic-tools">
      {!back ? <CompactCards compact={compact} onToggle={toggleCompact}/> : <>
        {expanded && <button type="button" className="bic-collections" aria-label="Back to collections"
          title="Back to collections" onClick={back}>
          <NavigationIcon name="chevron"/><span>Collections</span>
        </button>}
        <ModeSwitch mode={mode} switchMode={switchMode}/>
      </>}
    </div>
  </GameTool>;
}

function Library({book,open,compact}: {compact:boolean; book:Shelf; open: (collection: Collection)=>void}) {
  return <>
    <div className="bic-intro">
      <h2 tabIndex={-1}>Collections</h2>
      <p className="bic-quote">They say a picture is worth a thousand words...</p>
    </div>
    <div className="bic-library" data-compact={compact || undefined}>{collections.map(story=>(
      <button className="bic-cover" key={story.id} data-story={story.id} onClick={()=>open(story)}>
        <span className="bic-binding">
          <Cover card={story.cover}/>
        </span>
        <span className="bic-summary">
          <small>{story.reference}</small>
          <strong>{story.title}</strong>
          <span>{story.pictures.length} {story.pictures.length===1 ? "picture" : "pictures"}</span>
          {(["free","number"] as const).map(mode=>{
            const states=story.pictures.map(item=>{
              const status=book[pageKey(story,item,mode)];
              return status?.finished ? "finished" : status?.count ? "started" : "empty";
            });
            const finished=states.filter(state=>state==="finished").length;
            const started=states.filter(state=>state==="started").length;
            return <span className="bic-track" key={mode}>
              <span>{modes[mode]}</span>
              <span>{finished} / {states.length}<span className={compact ? "bic-reader" : undefined}> finished</span><span className="bic-reader">, {started} in progress</span></span>
              <span className="bic-steps" aria-hidden="true">
                {states.map((state,i)=><span key={story.pictures[i]!.id} data-progress={state}/>)}
              </span>
            </span>;
          })}
          <span className="bic-open">Open collection <span aria-hidden="true">→</span></span>
        </span>
      </button>
    ))}</div>
  </>;
}

function PictureProgress({status}: {status?:Status}) {
  const {state,fraction,label}=pictureProgress(status);
  return <span className="bic-badge" data-progress={state} title={label}>
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <circle cx="18" cy="18" r="16" stroke="#91a4b4" strokeWidth="3"/>
      {fraction>0 && <circle cx="18" cy="18" r="16" stroke="currentColor" strokeWidth="3"
        transform="rotate(-90 18 18)" pathLength="1" strokeDasharray={fraction+" 1"}/>}
      <circle cx="18" cy="18" r="11.5" fill="currentColor"/>
      {state==="finished" && <path d="m12.5 18 3.7 3.8L24 14" stroke="#07392b" strokeWidth="2.8"
        strokeLinecap="round" strokeLinejoin="round"/>}
      {state==="started" && <g fill="#382509">
        <rect x="16.5" y="10.5" width="3" height="10" rx="1.5"/>
        <circle cx="18" cy="23.8" r="1.7"/>
      </g>}
    </svg>
    <span className="bic-reader">{label}</span>
  </span>;
}

type Shelf=Record<string,Status>;
type Session=Map<string,{drawing:Drawing;status:Status}>;

// An open picture reads only its own drawing. Gallery badges need just a
// count, and a completed print can be shown from a small local snapshot.
function readShelf(stories:readonly Collection[],session:Session,only?:Mode) {
  const shelf:Shelf={};
  for(const story of stories)for(const card of story.pictures)for(const mode of ["number","free"] as const){
    if(only && only!==mode)continue;
    const key=pageKey(story,card,mode);
    const entry=session.get(key);
    if(entry){shelf[key]=entry.status;continue;}
    try {
      const status=localStorage.getItem(key+".status");
      if(status){shelf[key]=JSON.parse(status);continue;}
      const data=localStorage.getItem(key);
      if(!data)continue;
      const {colors,finished}=JSON.parse(data);
      if(Array.isArray(colors))shelf[key]={finished:!!finished,count:colors.filter(Boolean).length,total:colors.length};
    }catch{ /* A corrupt or unavailable save does not block the gallery. */ }
  }
  return shelf;
}

function keepSnapshot(key:string,canvas:HTMLCanvasElement) {
  try{
    const small=document.createElement("canvas");
    small.width=small.height=360;
    small.getContext("2d")!.drawImage(canvas,0,0,360,360);
    localStorage.setItem(key+".thumb",small.toDataURL("image/webp",.87));
  }catch{ /* If space is tight, render the saved drawing on demand instead. */ }
}

function snapshot(key:string) {
  try{
    const url=localStorage.getItem(key+".thumb");
    if(url?.startsWith("data:image/"))return url;
  }catch{ /* session only */ }
}

function readPage(key:string,scene:Scene,mode:Mode) {
  try{return restore(scene,mode,localStorage.getItem(key));}catch{return blank(scene);}
}

function usePicture(card:Picture|undefined) {
  const [loaded,setLoaded]=useState<{card:Picture; scene?:Scene}>();
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    if(!card)return;
    let current=true;
    card.load().then(scene=>{ if(current)setLoaded({card,scene}); },
      ()=>{ if(current)setLoaded({card}); });
    return ()=>{current=false;};
  },[card,attempt]);
  const result=loaded?.card===card ? loaded : undefined;
  const pending=result && !result.scene ?
    <button onClick={()=>{setLoaded(undefined);retry(a=>a+1);}}>Retry picture</button> :
    <span role="status">Opening picture…</span>;
  return {scene:result?.scene,pending};
}

function Cover({card,finished}: {card:Picture; finished?:(scene:Scene)=>Paint[]}) {
  const {scene}=usePicture(!card.thumbnail || finished ? card : undefined);
  if(!scene)return card.thumbnail ? <img className="bic-art" src={card.thumbnail} alt="" loading="lazy"/> :
    <span style={{display:"block",aspectRatio:"1"}}/>;
  return <ColorPage purpose="cover" scene={scene} colors={finished?.(scene) ?? scene.pattern}/>;
}

export default withGameSession(BibleInColor);

function BibleInColor() {
  const [compact,setCompact]=useState(()=>{
    try { return localStorage.getItem(layoutKey)==="compact"; } catch { return false; }
  });
  function changeLayout(value:boolean) {
    setCompact(value);
    try { localStorage.setItem(layoutKey,value?"compact":"full"); } catch { /* session only */ }
  }
  const {pathname,search}=usePreviewLocation();
  const {story,card,mode,missing}=colorLocation(collections,pathname,search);
  const navigate=useNavigate();
  const {scene,pending}=usePicture(card);
  const [local,setLocal]=useState(true);
  const [session]=useState<Session>(()=>new Map());
  useGameProgress(local ? "idle" : "coloring");
  const book=useMemo(()=>card ? {} : readShelf(story ? [story] : collections,session,story ? mode : undefined),[card,story,mode,session]);
  const root=useRef<HTMLElement>(null);
  const focusNext=useRef<string|null>(null);

  // The shared game shell stays mounted while a picture chunk arrives, even
  // in full screen. Wait for its controls before handing keyboard focus back.
  useLayoutEffect(()=>{
    if(!focusNext.current || (card && !scene))return;
    const selector=focusNext.current;
    focusNext.current=null;
    const container=root.current;
    const page=container?.closest(".game-page");
    const target=page?.querySelector<HTMLButtonElement>(selector);
    const fallback=page?.querySelector<HTMLElement>(".bic-picture-toggle, .bic-current h2, .bic h2");
    const control=target && !target.disabled ? target : fallback;
    control?.focus({preventScroll:true});
    if(selector.startsWith("[data-"))control?.scrollIntoView({block:"nearest"});
    else if(selector===".bic h2" && container) {
      if(container.closest("[data-expanded]"))container.parentElement?.scrollTo({top:0});
      else if(page && page.getBoundingClientRect().top<60)page.scrollIntoView({block:"start"});
    }
  },[card,scene,story,mode]);
  function switchMode(value:Mode) {
    if(value===mode)return;
    focusNext.current=".bic-switch [aria-pressed=true]";
    void navigate(colorAddress(value,story,card),{replace:true,preventScrollReset:true});
  }
  function show(nextStory?:Collection,picture?:Picture) {
    focusNext.current=picture && root.current?.closest("[data-expanded]") ? ".bic-picture-toggle" :
      picture && card && nextStory ?
      (nextStory.pictures.indexOf(picture)>nextStory.pictures.indexOf(card) ? ".bic-forward" : ".bic-previous") :
      !nextStory ? '[data-story="'+story?.id+'"]' :
      !picture && card ? '[data-picture="'+card.id+'"]' :
      ".bic h2";
    void navigate(colorAddress(mode,nextStory,picture),{preventScrollReset:true});
  }
  function save(key:string, drawing:Drawing, current:Scene) {
    const {count,total}=paintProgress(current,mode,drawing);
    const status={count,total,finished:drawing.finished};
    try {
      if(count)localStorage.setItem(key,JSON.stringify(drawing));
      else localStorage.removeItem(key);
      if(count)localStorage.setItem(key+".status",JSON.stringify(status));
      else localStorage.removeItem(key+".status");
      if (session.delete(key) && !session.size) setLocal(true);
      if(mode==="free" && current.engraving){
        if(drawing.finished){
          const canvas=root.current?.querySelector<HTMLCanvasElement>(".bic-surface canvas");
          if(canvas)keepSnapshot(key,canvas);
        }else if(!count || localStorage.getItem(key+".thumb"))localStorage.removeItem(key+".thumb");
      }
    }catch{session.set(key,{drawing,status});setLocal(false);}
  }
  const page=story && card && pageKey(story,card,mode);
  const initial=useMemo(()=>page && scene ? session.get(page)?.drawing ?? readPage(page,scene,mode) : undefined,[page,scene,session,mode]);
  const destination=card ? {title:"pictures",back:()=>show(story)} :
    story ? {title:"collections",back:()=>show()} : parent;
  return <GamePage title={game.name} width="wide" parent={destination} primaryTools={scene ? "active" : "idle"}
    help={<>
      <p className="game-page__help-note">
        <strong>A note from the creator</strong>
        Bible in Color is my favorite part of Seeking His Kingdom right now. I planned every collection and designed
        each picture myself, refining it piece by piece. I also designed the interface and chose the wording and
        art style. AI generated the artwork from my designs and wrote the code behind the game.
      </p>
      <p>Open a collection and choose a coloring mode. Tap the magnifying glass to preview the original colors. Tap the picture to begin or continue. Tap its Scripture reference to read the passage.</p>
      <p>Use the back arrow to return to your pictures or collections. Outside full screen, the picture arrows also let you browse. Switch between the brush for Free Color and 123 for Color by Number.</p>
      <p>In full screen, tap the three dots for the picture title and Scripture reference. On narrow screens you’ll also find Help, Instructions and appearance settings there.</p>
      <p>Use Export to save your progress as an image, print a blank template, or download the completed picture.</p>
      <p>Each mode keeps its own progress in this browser when storage is available. Start over clears only the open picture in that mode.</p></>}
    instructions={<><p>In Color by Number, pick a color, then tap the highlighted spaces with its number. The next color is selected when you finish a number. Find zooms in on a matching space.</p>
      <p>In Free Color, tap any space to paint or repaint it. Use Erase in the palette to remove a color. Choose Finish when you’re ready, even if some spaces are blank.</p>
      <p>In full screen, tap the current color to open the palette or use the bottom arrows to switch colors. On small screens, the gold checkmark means Finish.</p>
      <p>Pinch with two fingers or use + and − to zoom. Drag to pan. In full screen, scroll over the picture to zoom at the pointer. Outside full screen, hold Ctrl while scrolling.</p>
      <p>On a keyboard, focus the picture and use the arrows to move between spaces, then press Enter to paint.</p></>}
    related={related}>
    <BookTools mode={mode} switchMode={switchMode} compact={compact} toggleCompact={()=>changeLayout(!compact)}
      back={story ? ()=>show() : undefined} picture={!!scene}/>
    <section className="bic" ref={root} aria-label="Bible coloring book">
      {missing && <p role="status">That picture or collection is unavailable. Choose another below.</p>}
      {!story ? <Library book={book} open={show} compact={compact}/> :
        card && !scene ? pending : scene && page && initial ?
        <StudioPlate key={story.id+"."+scene.id} scene={scene}>
          <Studio key={page} switchMode={switchMode} collection={story} scene={scene} mode={mode} initial={initial}
            save={drawing=>save(page,drawing,scene)} choose={item=>show(story,item)}/>
        </StudioPlate> : <>
        <div className="bic-intro">
          <h2 tabIndex={-1}>{story.title}</h2>
        </div>
        <div className="bic-gallery" data-collection={story.id}>{story.pictures.map((item)=>{
          // Numbered completions reproduce the source. Only finished Free Color cards need a custom render.
          const key=pageKey(story,item,mode);
          const finished=book[key]?.finished;
          const {colors,spaces}=pictureTotals(story,item,mode);
          const thumb=finished && item.thumbnail && mode==="free" && !session.has(key) ? snapshot(key) : undefined;
          return <div key={item.id} className="bic-card">
            <button data-picture={item.id} onClick={()=>show(story,item)}>
              {thumb ? <img className="bic-art" src={thumb} alt="" loading="lazy"/> :
                <Cover card={item} finished={finished && mode==="free" ? art=>(session.get(key)?.drawing ?? readPage(key,art,mode)).colors : undefined}/>}
              <PictureProgress status={book[key]}/>
              <span className="bic-card-title"><small>{item.label}</small>
                <strong>{item.title}</strong>
                <span className="bic-ref">{item.reference}</span>
                <span className="bic-totals">
                  <span>{colors} colors</span><span>{spaces.toLocaleString("en-US")} spaces</span>
                </span>
              </span>
            </button>
            <PicturePreview card={item}/>
          </div>;
        })}</div>
      </>}
      {!local && <p role="status">Storage unavailable. Progress lasts until you leave the game.</p>}
    </section>
  </GamePage>;
}

function ZoomControls({scene,view,setView,aspect=1}: {scene:Scene; view:typeof fit; setView:(view:typeof fit)=>void; aspect?:number}) {
  function zoom(direction:1|-1) {
    setView(zoomPicture(scene,view,aspect,direction));
  }
  return <>
    <button aria-label="Zoom out" disabled={view.zoom===1} onClick={()=>zoom(-1)}>−</button>
    <button aria-label="Fit picture" onClick={()=>setView(fit)}>{view.zoom}×</button>
    <button aria-label="Zoom in" disabled={view.zoom>=zoomLimit(scene,aspect)} onClick={()=>zoom(1)}>+</button>
  </>;
}

function PicturePreview({card}: {card:Picture}) {
  const panel=useRef<HTMLDialogElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const [view,setView]=useState(fit);
  const [open,setOpen]=useState(false);
  const {scene,pending}=usePicture(open ? card : undefined);
  const label="Preview "+card.title;
  return <>
    <button type="button" className="bic-look" ref={trigger} aria-label={label} title={label}
      aria-haspopup="dialog" onClick={()=>{setOpen(true);panel.current?.showModal();}}>
      <NavigationIcon name="search"/>
    </button>
    <dialog className="bic-viewer" ref={panel} aria-label={label}
      onClose={()=>{setOpen(false);setView(fit);trigger.current?.focus({preventScroll:true});}}
      onKeyDown={event=>{
        if (view.zoom===1) return;
        const dx=Number(event.key==="ArrowRight")-Number(event.key==="ArrowLeft");
        const dy=Number(event.key==="ArrowDown")-Number(event.key==="ArrowUp");
        if (!dx && !dy) return;
        event.preventDefault();
        const size=side/view.zoom;
        setView(focus(view.x+size*(.5+dx/4),view.y+size*(.5+dy/4),view.zoom));
      }}>
      <header>
        <h2>{card.title}</h2>
        <button type="button" aria-label="Close preview" onClick={()=>panel.current?.close()}>×</button>
      </header>
      <div className="bic-original">
        {open && !scene ? pending : scene && <ColorPage purpose="preview" scene={scene} {...completedPicture(scene)} view={view} setView={setView}/>}
      </div>
      <div className="bic-zoom">
        {scene && <ZoomControls scene={scene} view={view} setView={setView}/>}
      </div>
    </dialog>
  </>;
}

function PictureIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="4" width="20" height="16" rx="2.5"/>
    <circle cx="8" cy="9.5" r="1.5"/>
    <path d="m3 18 5-5 3 3 5-6 6 6"/>
  </svg>;
}

type StudioProps = {
  collection: Collection; scene: Scene; mode: Mode; initial: Drawing;
  save: (drawing: Drawing)=>void; choose: (picture?: Picture)=>void; switchMode: (mode:Mode)=>void;
};
function Studio({collection,scene,mode,initial,save,choose,switchMode}: StudioProps) {
  const expanded=useGameExpanded();
  const stage=useRef<HTMLDivElement>(null);
  const [ratio,setRatio]=useState(1);
  const aspect=expanded ? ratio : 1;
  const [panel,setPanel]=useState<"picture"|"palette"|null>(null);
  const paletteToggle=useRef<HTMLButtonElement>(null);
  const settings=useCompactGameSettings();
  const pictureToggle=useRef<HTMLButtonElement>(null);
  const pictureId=useId();
  const panelId=useId();
  const pictureOpen=expanded && panel==="picture";
  const open=expanded && panel==="palette";
  const overlay=pictureOpen || open;
  useLayoutEffect(()=>{
    const element=stage.current;
    if(!element || !expanded)return;
    const observer=new ResizeObserver(([entry])=>{
      const {width,height}=entry!.contentRect;
      if(width && height)setRatio(width/height);
    });
    observer.observe(element);
    return ()=>{observer.disconnect();setPanel(null);};
  },[expanded]);

  const closeTools=useCallback(()=>{
    setPanel(null);
    const trigger=pictureOpen ? pictureToggle : paletteToggle;
    trigger.current?.focus({preventScroll:true});
  },[pictureOpen]);
  useEffect(()=>{
    if(!overlay)return;
    function escape(event:KeyboardEvent) {
      if(event.key!=="Escape" || document.querySelector("dialog[open]"))return;
      event.preventDefault();
      closeTools();
    }
    // Dismiss the active controls before Escape exits the game.
    document.addEventListener("keydown",escape,true);
    return ()=>document.removeEventListener("keydown",escape,true);
  },[overlay,closeTools]);

  const position=collection.pictures.findIndex(item=>item.id===scene.id);
  const picture=collection.pictures[position]!;
  const previousPicture=collection.pictures[position-1];
  const nextPicture=collection.pictures[position+1];
  const inks=pagePalette(scene,mode);
  const name=(c: Ink)=>swatch(scene,c).name;
  const numbered=mode==="number";
  const [page,setPage]=useState<Page>({drawing:initial,undo:[]});
  const {drawing}=page;
  const finishHeading=useRef<HTMLDivElement>(null);
  const palette=useRef<HTMLDivElement>(null);
  const previouslyFinished=useRef(drawing.finished);
  useLayoutEffect(()=>{
    if(drawing.finished!==previouslyFinished.current){
      previouslyFinished.current=drawing.finished;
      if(drawing.finished)finishHeading.current?.focus({preventScroll:expanded});
      else (expanded ? paletteToggle.current : palette.current?.querySelector<HTMLButtonElement>("button:enabled"))?.focus({preventScroll:true});
    }
  },[drawing.finished,expanded]);
  // Count unpainted spaces once per drawing, never per swatch or pan.
  const counts=useMemo(()=>{
    const totals=new Map<Ink,number>();
    if(numbered)scene.pattern.forEach((pigment,i)=>{
      if(!drawing.colors[i])totals.set(pigment,(totals.get(pigment)??0)+1);
    });
    return totals;
  },[numbered,scene,drawing]);
  const left=(pigment:Ink)=>counts.get(pigment)??0;
  const [ink,setInk]=useState<Paint>(()=>numbered ? nextInk(scene,initial,inks[0]!) : inks.includes("teal") ? "teal" : inks[0]!);
  const [view,setView]=useState(fit);
  const surface=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const element=surface.current;
    if(!element || overlay)return;
    let travel=0, last=0;
    const wheel=(event:WheelEvent)=>{
      // On the regular page, leave ordinary scrolling to the browser.
      if(!expanded && !event.ctrlKey)return;
      if(event.buttons || event.shiftKey || event.altKey || event.metaKey ||
        !event.deltaY || Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
      event.preventDefault();
      // A mouse notch steps once. Group small trackpad deltas into steps.
      if(event.timeStamp-last>180 || travel*event.deltaY<0)travel=0;
      last=event.timeStamp;
      travel+=event.deltaY;
      if(event.deltaMode===WheelEvent.DOM_DELTA_PIXEL && Math.abs(event.deltaY)<40 && Math.abs(travel)<80)return;
      travel=0;
      const rect=element.getBoundingClientRect();
      const size=Math.min(rect.width,rect.height);
      if(!size)return;
      const dx=(event.clientX-rect.left-rect.width/2)/size;
      const dy=(event.clientY-rect.top-rect.height/2)/size;
      const direction=event.deltaY<0 ? 1 : -1;
      setView(current=>zoomPicture(scene,current,aspect,direction,dx,dy));
    };
    element.addEventListener("wheel",wheel,{passive:false});
    return ()=>element.removeEventListener("wheel",wheel);
  },[aspect,expanded,overlay,scene]);
  const [notice,setNotice]=useState("");
  const brush=useRef<Paint>(ink);
  const reset=useRef<HTMLDialogElement>(null);
  const {count,total}=paintProgress(scene,mode,drawing);

  function commit(next: Page, brush=ink) {
    setPage(next);
    save(next.drawing);
    setInk(numbered ? nextInk(scene,next.drawing,brush??inks[0]!) : brush);
    setNotice("");
    if (next.drawing.finished) {
      setView(fit);
      setPanel(null);
    }
  }
  function paint(i: number) {
    const next=color(page,scene,mode,i,ink);
    if (next!==page) commit(next);
    else if (numbered && !drawing.colors[i]) setNotice("That space needs "+(inks.indexOf(scene.pattern[i]!)+1)+".");
  }
  function find() {
    const i=scene.pattern.findIndex((c,i)=>c===ink && !drawing.colors[i]);
    if (i<0) return;
    if(overlay)closeTools();
    const [x,y]=scene.labels[i]!;
    const scale=scene.markers?.scales[i];
    const zoom=scale ? Math.min(12,Math.max(4,Math.ceil(3/scale))) : scene.engraving ? 4 : 3;
    setView(focus(x!,y!,Math.max(zoom,view.zoom,fillZoom(aspect))));
    setNotice("");
  }
  function select(c: Ink) {
    setInk(c);
    setNotice("");
    if(overlay)closeTools();
  }
  const active=ink??brush.current??inks[0]!;
  const swatchColor=swatch(scene,active).hex;
  const number=inks.indexOf(active)+1;
  const inkTitle=!ink ? "Erase" : numbered ? number+" "+name(ink)+", "+left(ink)+" left" : name(ink);
  const canCycle=!numbered || inks.some(c=>c!==active && left(c)>0);
  function cycle(direction:1|-1) { select(stepInk(scene,drawing,mode,active,direction)); }
  function erase(){
    if(ink){ brush.current=ink;setInk(null);setNotice("");if(open)closeTools(); }
    else select(active);
  }

  const action=numbered ?
    <button className="bic-find" aria-label={"Find "+number} title={"Find "+number} onClick={find}>
      Find{!expanded && " "+number}
    </button> :
    <button className="bic-primary bic-finish-button" aria-label="Finish" title="Finish" disabled={!count}
      onClick={()=>commit({...page,drawing:{...drawing,finished:true}})}>
      {expanded && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"/></svg>}
      <span>Finish</span>
    </button>;

  const details=expanded && <button ref={pictureToggle} className="bic-picture-toggle" aria-expanded={pictureOpen}
    aria-controls={pictureId} aria-label={"More, "+scene.label+", "+scene.title}
    title={settings ? "More options" : scene.title+" · "+scene.reference}
    onClick={event=>{
      setPanel(pictureOpen ? null : "picture");
      if(!pictureOpen && event.detail===0)requestAnimationFrame(()=>{
        document.getElementById(pictureId)?.querySelector("h2")?.focus();
      });
    }}>
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/>
    </svg>
  </button>;
  const navigation=(
    <div className="bic-nav" role="group" aria-label="Picture controls">
      {expanded && <button className="bic-pictures" aria-label="Pictures" title="Back to pictures" onClick={()=>choose()}>
        <NavigationIcon name="chevron"/><PictureIcon/><span>Pictures</span>
      </button>}
      {!expanded && <div className="bic-stepper" role="group" aria-label="Browse pictures">
        <button className="bic-previous" aria-label="Previous picture" disabled={!previousPicture}
          title={previousPicture ? "Previous picture · "+previousPicture.title : "First picture"}
          onClick={()=>choose(previousPicture)}><NavigationIcon name="chevron"/></button>
        <button className="bic-forward" aria-label="Next picture" disabled={!nextPicture}
          title={nextPicture ? collection.nextLabel+" · "+nextPicture.title : "Last picture"}
          onClick={()=>choose(nextPicture)}><NavigationIcon name="chevron"/></button>
      </div>}
      {expanded && <ModeSwitch mode={mode} switchMode={switchMode}/>}
      <PictureExport scene={scene} drawing={drawing} numbered={numbered}/>
      <button className="bic-reset" aria-label="Start over" title="Start over" disabled={!count} onClick={()=>reset.current?.showModal()}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3.5 4v6h6M4 10a8.5 8.5 0 1 1 1.5 7"/>
        </svg><span>Start over</span>
      </button>
      {details}
    </div>
  );
  const extent="min(100%, "+(100*view.zoom)+"cqmin)";
  return <div className="bic-studio" data-print={scene.engraving ? true : undefined} data-finished={drawing.finished || undefined}>
    <div className="bic-head" hidden={expanded && !pictureOpen} id={pictureId}>
      <div className="bic-current">
        <h2 tabIndex={-1}><small>{scene.label}</small> {scene.title}</h2>
        <SeeScripture source={scene.reference} variant="compact"/>
      </div>
      {settings && <div className="bic-settings" role="group" aria-label="Game settings">{settings}</div>}
      <GameTool inlineUntilExpanded>
        {expanded ? <div className="bic bic-toolbar">{navigation}</div> : navigation}
      </GameTool>
    </div>
    <dialog ref={reset} aria-label="Start over">
      <p>Clear {scene.title} in {modes[mode]}?</p>
      <button onClick={()=>reset.current?.close()}>Cancel</button>
      <button onClick={()=>{commit({drawing:blank(scene),undo:[]});setView(fit);reset.current?.close();}}>Clear picture</button>
    </dialog>
    <div className="bic-stage" ref={stage}>
      <div className="bic-surface" ref={surface} style={expanded ? {width:extent,height:extent} : undefined}>
        <ColorPage purpose="play" scene={scene} colors={drawing.colors} numbered={numbered} aspect={aspect}
          ink={ink} paint={drawing.finished ? undefined : paint} view={view} setView={setView}/>
      </div>
      {overlay && <div className="bic-dismiss" onClick={closeTools}/>}
    </div>
    {drawing.finished ? <section className="bic-finish" aria-label="Finished picture">
      <div className="bic-finish-heading" tabIndex={-1} ref={finishHeading}>
        <strong role="status"><span aria-hidden="true">✓</span> Picture complete</strong>
        {expanded && <h2>{scene.label} · {scene.title}</h2>}
        {expanded && <SeeScripture source={scene.reference} variant="compact"/>}
      </div>
      <button className="bic-primary" onClick={()=>choose(nextPicture)}>
        {nextPicture ? "Next picture" : "Back to collection"}
        <NavigationIcon name="chevron"/>
      </button>
      <div className="bic-finish-links">
        <FinishedPictureExport scene={scene} drawing={drawing} numbered={numbered}/>
        <ShareLinkButton path={colorAddress(mode,collection,picture)} title={scene.title+" · Bible in Color"} label="Share link"/>
      </div>
      <div className="bic-zoom">
        <ZoomControls scene={scene} view={view} setView={setView} aspect={aspect}/>
        {!numbered && <button onClick={()=>commit({...page,drawing:{...drawing,finished:false}})}>Keep coloring</button>}
      </div>
    </section> : <div className="bic-controls">
      <div className="bic-bar">
        {expanded && <div className="bic-cycle" role="group" aria-label="Color selection">
          <button aria-label="Previous color" title="Previous color" disabled={!canCycle} onClick={()=>cycle(-1)}><NavigationIcon name="chevron"/></button>
          <button ref={paletteToggle} className="bic-picked" aria-expanded={open} aria-controls={panelId}
            aria-label={"Current color: "+inkTitle+", "+(open ? "close" : "open")+" palette"}
            title={open ? "Close palette" : "Open palette"} onClick={()=>setPanel(open ? null : "palette")}>
            <span className="bic-chip" style={{background:ink ? swatchColor : "transparent",color:ink ? swatchText(swatchColor) : undefined}}>
              {!ink ? "×" : numbered ? number : ""}
            </span>
            <span className="bic-ink-name">{ink ? name(ink) : "Erase"}
              {ink && numbered && <small>{left(ink)} left</small>}
            </span>
          </button>
          <button aria-label="Next color" title="Next color" disabled={!canCycle} onClick={()=>cycle(1)}><NavigationIcon name="chevron"/></button>
        </div>}
        <div className="bic-zoom">
          <ZoomControls scene={scene} view={view} setView={setView} aspect={aspect}/>
          {!expanded && numbered && action}
          <button className="bic-undo" aria-label="Undo" title="Undo" onClick={()=>commit(undo(page))} disabled={!page.undo.length}>
            {expanded ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12h-3"/>
            </svg> : "Undo"}
          </button>
        </div>
        {expanded && action}
      </div>
      <div className="bic-tray" id={panelId} hidden={expanded && !open}>
        <div className="bic-count" role="status">
          <span>{modes[mode]}</span>
          <span>{count} / {total}</span>
          <progress value={count} max={total} aria-label="Areas colored"/>
        </div>
          <div className="bic-palette" ref={palette} role="group" aria-label="Palette">
            {inks.map((c,i)=>{
              const remaining=left(c);
              const done=numbered&&!remaining;
              const backgroundColor=swatch(scene,c).hex;
              return <button key={c} title={name(c)} disabled={done} aria-pressed={ink===c} aria-label={
                numbered ? (i+1)+" "+name(c)+", "+remaining+" left" : name(c)} onClick={()=>select(c)}>
                <span style={{backgroundColor,color:swatchText(backgroundColor)}}>
                  {done ? "✓" : numbered ? i+1 : ink===c ? "✓" : ""}
                </span>
              </button>;
            })}
          </div>
          <p className="bic-note" aria-live="polite">
            {notice || (ink===null ? "Tap a space to erase." : numbered ?
              "Tap "+number+" · "+name(ink)+" · "+left(ink)+" left" : "Paint with "+name(ink))}
          </p>
        <div className="bic-actions">
          {!numbered && <button aria-pressed={!ink} onClick={erase}>Erase</button>}
          {!expanded && !numbered && action}
        </div>
      </div>
    </div>}
  </div>;
}
