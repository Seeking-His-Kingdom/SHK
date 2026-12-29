import { useEffect, useRef, useState } from "react";
import { NavigationIcon } from "../shared/NavigationIcon";
import { HubPage } from "../shared/HubPage";
import { SeeScripture } from "../shared/SeeScripture";
import { usePreviewLocation } from "../shared/site-map/current";
import { GamePage } from "./GamePage";
import { previews } from "./previews";
import { PictureExport } from "./PictureExport";
import { ColorPage } from "./ColorPage";
import { paletteFor, swatch, side, type Ink, type Scene } from "./colorArt";
import {
  available, blank, collections, color, fit, focus, nextInk, pageKey, paintProgress, progress, restore, swatchText, undo,
  type Collection, type Drawing, type Mode, type Page, type Paint,
} from "./colorBook";
import "./bible-color.css";

const parent = { title:"Miscellaneous Games", to:"/games/miscellaneous" };
const game = previews.color;
const modes = { free:"Free Color", number:"Color by Number" };
const related = [previews.light,previews.pieces].map(item=>({ title:item.name,to:item.url,playable:true }));

export default function MiscGamesPreview() {
  const {search,key} = usePreviewLocation();
  const playing = new URLSearchParams(search).get("preview")===game.id;
  const previous=useRef(playing);
  useEffect(()=>{
    if (previous.current===playing) return;
    previous.current=playing;
    document.querySelector<HTMLElement>(playing ? ".game-page h1" : 'a[href="'+game.url+'"]')?.focus();
  },[playing]);
  if (playing) return <BibleInColor key={key}/>;
  const {cover}=collections[0]!;
  const artwork=<ColorPage scene={cover} colors={cover.pattern}/>;
  return <HubPage heading={parent.title} groups={[{id:"misc-games",items:[{...game,artwork}]}]}/>;
}

const layoutKey="shk.bible-in-color.layout";

function Library({book,open,compact,change}: {compact:boolean; change:(value:boolean)=>void; book: Record<string,Drawing>; open: (collection: Collection)=>void}) {
  return <>
    <div className="bic-intro">
      <h2 tabIndex={-1}>Collections</h2>
      <p className="bic-quote">They say a picture is worth a thousand words...</p>
      <div className="bic-modes" role="group" aria-label="Collection cards">
        <button aria-pressed={!compact} onClick={()=>change(false)}>Full</button>
        <button aria-pressed={compact} onClick={()=>change(true)}>Compact</button>
      </div>
    </div>
    <div className="bic-library" data-compact={compact || undefined}>{collections.map(story=>(
      <button className="bic-cover" key={story.id} data-story={story.id} onClick={()=>open(story)}>
        <span className="bic-binding">
          <ColorPage scene={story.cover} colors={story.cover.pattern}/>
        </span>
        <span className="bic-summary">
          <small>{story.reference}</small>
          <strong>{story.title}</strong>
          <span>{story.pictures.length} {story.pictures.length===1 ? "picture" : "pictures"}</span>
          {(["free","number"] as const).map(mode=>{
            const states=progress(story,book,mode);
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

function readBook() {
  const book: Record<string,Drawing> = {};
  let local=true;
  for (const story of collections) {
    for (const scene of story.pictures) {
      for (const mode of ["free","number"] as const) {
        const key=pageKey(story,scene,mode);
        let saved=null;
        try { saved=localStorage.getItem(key); } catch { local=false; }
        book[key]=restore(scene,mode,saved);
      }
    }
  }
  return {book,local};
}

function BibleInColor() {
  const [compact,setCompact]=useState(()=>{
    try { return localStorage.getItem(layoutKey)==="compact"; } catch { return false; }
  });
  function changeLayout(value:boolean) {
    setCompact(value);
    try { localStorage.setItem(layoutKey,value?"compact":"full"); } catch { /* session only */ }
  }
  const [{story,scene},navigate]=useState<{story?: Collection; scene?: Scene}>({});
  const [mode,setMode]=useState<Mode>("number");
  const [{book,local},setSaved]=useState(readBook);
  const root=useRef<HTMLElement>(null);
  function show(nextStory?: Collection, picture?: Scene) {
    navigate({story: nextStory,scene:picture});
    requestAnimationFrame(()=>{
      const backTo = !nextStory ? '[data-story="'+story?.id+'"]' :
        !picture && scene ? '[data-picture="'+scene.id+'"]' : null;
      const target=root.current?.querySelector<HTMLElement>(backTo ?? "h2");
      target?.focus({preventScroll:true});
      if (!backTo) {
        const container=root.current;
        if (container?.closest("[data-expanded]")) container.parentElement?.scrollTo({top:0});
        else if (container && (container.getBoundingClientRect().top<60 || container.getBoundingClientRect().bottom>window.innerHeight)) container.scrollIntoView({block:"start"});
      } else target?.scrollIntoView({block:"nearest"});
    });
  }
  function save(key: string, drawing: Drawing) {
    let stored=local;
    try {
      if (drawing.colors.some(Boolean)) localStorage.setItem(key,JSON.stringify(drawing));
      else localStorage.removeItem(key);
    } catch { stored=false; }
    setSaved({book:{...book,[key]:drawing},local:stored});
  }
  const page=story && scene && pageKey(story,scene,mode);
  const destination=scene ? {title:"pictures",back:()=>show(story)} :
    story ? {title:"collections",back:()=>show()} : parent;
  return <GamePage title={game.name} width="wide" parent={destination}
    help={<><p>Open a collection and choose a coloring mode. Tap the magnifying glass to preview the original colors. Tap the picture to begin or continue. Tap its Scripture reference to read the passage.</p>
      <p>Use Export to download your picture or a blank template for coloring elsewhere.</p>
      <p>Each mode keeps its own progress in this browser when storage is available. Start over clears only the open picture in that mode.</p></>}
    instructions={<><p>In Color by Number, pick a color, then tap the highlighted spaces with its number. The next color is selected when you finish a number. Find zooms in on a matching space.</p>
      <p>In Free Color, tap any space to paint or repaint it. Use Erase to remove a color. Choose Done whenever you like.</p>
      <p>Zoom in with + and drag to move around the picture. On a keyboard, focus the picture and use the arrows to move between spaces, then press Enter to paint.</p></>}
    related={related}>
    <section className="bic" ref={root} aria-label="Bible coloring book">
      {!story ? <Library book={book} open={show} compact={compact} change={changeLayout}/> :
        scene && page ? <Studio key={page} collection={story} scene={scene} mode={mode} initial={book[page] ?? blank(scene)}
        save={drawing=>save(page,drawing)} choose={item=>show(story,item)}/> : <>
        <div className="bic-intro">
          <button className="bic-up" onClick={()=>show()}>‹ Collections</button>
          <h2 tabIndex={-1}>{story.title}</h2>
          <div className="bic-modes" role="group" aria-label="Coloring mode">
            {(["free","number"] as const).map(value=><button key={value}
              aria-pressed={mode===value} onClick={()=>setMode(value)}>{modes[value]}</button>)}
          </div>
          <p>{mode==="number" ? "Choose a picture and match the colors to the numbers." : "Choose a picture and make it your own."}</p>
        </div>
        <div className="bic-gallery" data-collection={story.id}>{story.pictures.map((item)=>{
          // Numbered completions reproduce the source. Only finished Free Color cards need a custom render.
          const drawing=book[pageKey(story,item,mode)] ?? blank(item);
          const {count,total}=paintProgress(item,mode,drawing);
          const state=drawing.finished ? "Finished" : count ? "Continue · "+count+" / "+total : "";
          return <div key={item.id} className="bic-card">
            <button data-picture={item.id} onClick={()=>show(story,item)}>
              <ColorPage scene={item} numbered={mode==="number"} colors={drawing.finished && mode==="free" ? drawing.colors : item.pattern}/>
              <span className="bic-card-title"><small>{item.label}</small>
                {state && <span className="bic-badge" data-done={drawing.finished} title={state}>
                  <span aria-hidden="true">{drawing.finished ? "✓" : "!"}</span>
                  <span className="bic-reader">{state}</span>
                </span>}
                <strong>{item.title}</strong>
                <span className="bic-ref">{item.reference}</span>
              </span>
            </button>
            <PicturePreview scene={item}/>
          </div>;
        })}</div>
      </>}
      {!local && <p role="status">Storage unavailable. Progress lasts until you leave the game.</p>}
    </section>
  </GamePage>;
}

function ZoomControls({scene,view,setView}: {scene:Scene; view:typeof fit; setView:(view:typeof fit)=>void}) {
  function zoom(amount: number) {
    const center=side/view.zoom/2;
    setView(focus(view.x+center,view.y+center,view.zoom+amount));
  }
  return <>
    <button aria-label="Zoom out" disabled={view.zoom===1} onClick={()=>zoom(-1)}>−</button>
    <button aria-label="Fit picture" onClick={()=>setView(fit)}>{view.zoom}×</button>
    <button aria-label="Zoom in" disabled={view.zoom===(scene.engraving ? 6 : 4)} onClick={()=>zoom(1)}>+</button>
  </>;
}

// A fast pan can start a browser fling that consumes the next tap on Close.
// Only the zoomed preview handles its own scrolling.
function containPreviewDrag(element: HTMLDivElement | null) {
  if (!element) return;
  const preventScroll=(event:TouchEvent)=>event.preventDefault();
  element.addEventListener("touchmove",preventScroll,{passive:false});
  return ()=>element.removeEventListener("touchmove",preventScroll);
}

function PicturePreview({scene}: {scene:Scene}) {
  const panel=useRef<HTMLDialogElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const [view,setView]=useState(fit);
  const [open,setOpen]=useState(false);
  const label="Preview "+scene.title;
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
        <h2>{scene.title}</h2>
        <button type="button" aria-label="Close preview" onClick={()=>panel.current?.close()}>×</button>
      </header>
      <div className="bic-original" ref={view.zoom>1 ? containPreviewDrag : undefined}>
        {open && <ColorPage scene={scene} colors={scene.pattern} numbered view={view} setView={setView}/>}
      </div>
      <div className="bic-zoom">
        <ZoomControls scene={scene} view={view} setView={setView}/>
      </div>
    </dialog>
  </>;
}

type StudioProps = { collection: Collection; scene: Scene; mode: Mode; initial: Drawing; save: (drawing: Drawing)=>void; choose: (picture?: Scene)=>void };
function Studio({collection,scene,mode,initial,save,choose}: StudioProps) {
  const nextPicture=collection.pictures[collection.pictures.indexOf(scene)+1];
  const inks=paletteFor(scene);
  const name=(c: Ink)=>swatch(scene,c).name;
  const numbered=mode==="number";
  const [page,setPage]=useState<Page>({drawing:initial,undo:[]});
  const {drawing}=page;
  const [ink,setInk]=useState<Paint>(numbered ? nextInk(scene,initial,inks[0]!) : inks.includes("teal") ? "teal" : inks[0]!);
  const [view,setView]=useState(fit);
  const [notice,setNotice]=useState("");
  const brush=useRef<Paint>(ink);
  const reset=useRef<HTMLDialogElement>(null);
  const {count,total}=paintProgress(scene,mode,drawing);

  function commit(next: Page, brush=ink) {
    setPage(next);
    save(next.drawing);
    setInk(numbered ? nextInk(scene,next.drawing,brush??inks[0]!) : brush);
    setNotice("");
    if (next.drawing.finished) setView(fit);
  }
  function paint(i: number) {
    const next=color(page,scene,mode,i,ink);
    if (next!==page) commit(next);
    else if (numbered && !drawing.colors[i]) setNotice("That space needs "+(inks.indexOf(scene.pattern[i]!)+1)+".");
  }
  function find() {
    const i=scene.pattern.findIndex((c,i)=>c===ink && !drawing.colors[i]);
    if (i<0) return;
    const [x,y]=scene.labels[i]!;
    setView(focus(x!,y!,Math.max(scene.engraving ? 4 : 3,view.zoom)));
    setNotice("");
  }
  function select(c: Ink) { setInk(c);setNotice(""); }

  return <div className="bic-studio" data-print={scene.engraving ? true : undefined}>
    <div className="bic-current">
      <h2 tabIndex={-1}><small>{scene.label}</small> {scene.title}</h2>
      <SeeScripture source={scene.reference} variant="compact"/>
    </div>
    <div className="bic-surface">
      <ColorPage scene={scene} colors={drawing.colors} numbered={numbered}
        ink={ink} paint={drawing.finished ? undefined : paint} view={view} setView={setView}/>
    </div>
    <div className="bic-controls">
      <div className="bic-count" role="status">
        <span>{drawing.finished ? "Picture complete" : modes[mode]}</span>
        <span>{count} / {total}</span>
        <progress value={count} max={total} aria-label="Areas colored"/>
      </div>
      <div className="bic-zoom">
        <ZoomControls scene={scene} view={view} setView={setView}/>
        {numbered && !drawing.finished && <button onClick={find}>Find {ink && inks.indexOf(ink)+1}</button>}
      </div>
      {!drawing.finished && <>
        <div className="bic-palette" role="group" aria-label="Palette">
          {inks.map((c,i)=>{
            const remaining=available(scene,drawing,c);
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
            "Tap "+(inks.indexOf(ink)+1)+" · "+name(ink)+" · "+available(scene,drawing,ink)+" left" : "Paint with "+name(ink))}
        </p>
      </>}
      <div className="bic-actions">
        {!drawing.finished && <button onClick={()=>commit(undo(page))} disabled={!page.undo.length}>Undo</button>}
        {!numbered && !drawing.finished && <button aria-pressed={!ink}
          onClick={()=>{if (ink) { brush.current=ink;setInk(null); } else select(brush.current??inks[0]!);}}>Erase</button>}
        {!numbered && <button className="bic-primary" disabled={!count}
          onClick={()=>commit({...page,drawing:{...drawing,finished:!drawing.finished}})}>
          {drawing.finished ? "Keep coloring" : "Done"}</button>}
        {drawing.finished && nextPicture &&
          <button className="bic-primary" onClick={()=>choose(nextPicture)}>{collection.nextLabel}</button>}
      </div>
      <div className="bic-nav">
        <button onClick={()=>choose()}>‹ Pictures</button>
        <PictureExport scene={scene} drawing={drawing} numbered={numbered}/>
        <button disabled={!count} onClick={()=>reset.current?.showModal()}>Start over</button>
      </div>
      <dialog ref={reset} aria-label="Start over">
        <p>Clear {scene.label} in {modes[mode]}?</p>
        <button onClick={()=>reset.current?.close()}>Cancel</button>
        <button onClick={()=>{commit({drawing:blank(scene),undo:[]});setView(fit);reset.current?.close();}}>Clear picture</button>
      </dialog>
    </div>
  </div>;
}
