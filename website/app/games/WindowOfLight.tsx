import { GameTool } from "./GamePage";
import { useKidsSound } from "./KidsSounds";
import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { BackPicture, ChildrenGame, GuideHand, ParentReading } from "./ChildrenGame";
import { GlassArt, Motif } from "./GlassArt";
import { clearWindow, colors, paintPane, undoPaint, type Drawing, type Paint } from "./glass";
import { pictures, type Picture } from "./glassScenes";
import { previews } from "./previews";
import "./light.css";

type View = "pictures" | "paint" | "finished";

function WindowsIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path d="M2 21V9a4 4 0 0 1 8 0v12ZM14 21V9a4 4 0 0 1 8 0v12Z" />
  </svg>;
}

export function WindowCover() {
  return <span className="light-cover" aria-hidden="true">
    <GlassArt picture={pictures[0]!} partial />
    <span className="light-cover-paints">
      {[2,0,6,5,4,3].map(i => <span key={i} style={{ background: colors[i]!.bright }}>
        <svg viewBox="0 0 24 24" fill="currentColor"><Motif index={i} /></svg>
      </span>)}
    </span>
  </span>;
}

function ChooseWindow({ drawings, choose }: { drawings: Drawing[]; choose: (i: number) => void }) {
  return <div className="light-picker">
    <h2>Choose a picture</h2>
    <div className="light-pictures">
      {pictures.map((picture, i) => {
        const drawing = drawings[i]!;
        return <button type="button" key={picture.name} aria-label={picture.name} onClick={() => choose(i)}>
          <GlassArt picture={picture} drawing={drawing.panes.some(p => p !== null) ? drawing : undefined} />
          <span>{picture.name}<span aria-hidden="true">▶</span></span>
        </button>;
      })}
    </div>
  </div>;
}

function ColorWindow({ picture, drawing, update, show }: {
  picture: Picture; drawing: Drawing; update: (next: Drawing) => void; show: (view: View) => void;
}) {
  const { play } = useKidsSound();
  const [brush, setBrush] = useState<Paint>(0);
  const [hint, setHint] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  function apply(index: number) {
    setHint(false);
    const next = paintPane(drawing, index, brush);
    if (next !== drawing && brush !== null) play("paint");
    update(next);
    setAnnouncement(picture.panes[index]!.name + (brush === null ? " cleared" : " colored " + colors[brush]!.name));
  }

  function undo() {
    const last = drawing.undo.at(-1);
    if (!last) return;
    setHint(false);
    update(undoPaint(drawing));
    setAnnouncement("Undid the change to " + picture.panes[last.pane]!.name);
  }

  const guide = picture.detail === "star" ? [50, 33] : picture.detail === "sheep" ? [45, 25] : [36, 40];
  return <>
    <div className="kids-bar light-bar">
      <Link to={previews.children.url} title="Back to Games" aria-label="Back to Games"><BackPicture /></Link>
      <h2 tabIndex={-1}>{picture.name}</h2>
      <GameTool inlineUntilExpanded>
        <button type="button" aria-label="Hint" title="Hint" aria-pressed={hint} onClick={() => setHint(!hint)}>
          <svg viewBox="0 0 28 28" aria-hidden="true" fill="currentColor" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M10 19c0-3-3-3-3-8a7 7 0 0 1 14 0c0 5-3 5-3 8Z" stroke="none" />
            <path d="M11 22h6m-5 3h4M1 11h2m22 0h2M4 3l2 2m16 0 2-2M4 18l-2 2m22-2 2 2" />
          </svg><span>Hint</span>
        </button>
      </GameTool>
    </div>
    <div className="light-workspace">
      <div className="light-window">
        <GlassArt picture={picture} drawing={drawing} onFill={apply} />
        {hint && <span className="light-point" style={{ left: guide[0] + "%", top: guide[1] + "%" }}><GuideHand /></span>}
      </div>
      <div className="light-tools">
        <p>{hint ? (brush === null ? "Tap glass to clear it" : "Tap any piece of glass") : "Pick a color, then tap the glass"}</p>
        <div className="light-paints" role="group" aria-label="Paint colors and tools">
          {colors.map(({ name, motif }, i) => <button type="button"
            key={name} className="light-paint" aria-pressed={brush === i}
            aria-label={name + ", " + motif} title={name} onClick={() => setBrush(i)}
            style={{ backgroundColor: colors[i]![drawing.tone] }}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><Motif index={i} /></svg>
            {brush === i && <span aria-hidden="true">✓</span>}
          </button>)}
          <button type="button" className="light-erase" title="Eraser" aria-label="Eraser"
            aria-pressed={brush === null} onClick={() => setBrush(null)}>
            <svg viewBox="0 0 32 32" aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <path fill="#f591a9" d="M3 19 18 4Q20 2 22 4L29 11Q31 13 29 15L15 29H11L3 21Z" />
              <path fill="#fffaf0" d="M3 19 10 12 21 23 15 29H11L3 21Z" />
              <path d="M12 29H30" />
            </svg>
          </button>
          <button type="button" className="light-undo" title="Undo" aria-label="Undo" aria-disabled={!drawing.undo.length} onClick={undo}>
            <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 4 4 12 12 20M5 12H19C32 12 32 28 19 28H13" />
            </svg>
          </button>
        </div>
        <div className="light-actions">
          <button type="button" onClick={() => show("pictures")}><WindowsIcon />Pictures</button>
          <button type="button" className="light-gold" onClick={() => { play("finish"); show("finished"); }}>
            <span aria-hidden="true">✓</span> Done
          </button>
        </div>
        <span className="light-voice" aria-live="polite">{announcement}</span>
      </div>
    </div>
  </>;
}

export function WindowOfLight() {
  const { stop } = useKidsSound();
  const [drawings, setDrawings] = useState(() => pictures.map(p => clearWindow(p.panes.length)));
  const [view, setView] = useState<View>("pictures");
  const [index, setIndex] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const entered = useRef(false);
  useLayoutEffect(() => { if (view !== "finished") stop(); }, [view, stop]);
  const picture = pictures[index]!;
  const drawing = drawings[index]!;

  function update(next: Drawing) {
    setDrawings(old => old.map((d, i) => i === index ? next : d));
  }

  useLayoutEffect(() => {
    if (!entered.current) return;
    const el = panel.current;
    const target = view === "pictures" ? el?.querySelectorAll("button")[index] : el?.querySelector("h2");
    target?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [view, index]);

  return <ChildrenGame title={previews.light.name} help={<>
    <p>Pick a picture. Tap a color, then tap a piece of glass. You can use the same color as often as you like.</p>
    <p>Tap a new color to paint over a piece. The eraser clears a piece and the curved arrow undoes your last change.</p>
    <p>Tap Done whenever you like. Keep Coloring lets you change your work. Play Again clears this picture and changes the colors.</p>
    <p>Pictures keeps your work while you switch scenes. Leaving the game clears all three.</p>
  </>} parentNote={<>
    <p>Children choose their own colors and decide when their window is finished. Matching patterns on the paint and glass help children tell colors apart.</p>
    <ul className="light-readings">{pictures.map(picture => <li key={picture.name}>
      <strong>{picture.name}</strong>
      <ParentReading source={picture.reference} />
    </li>)}</ul>
  </>}>
    <div className="light-studio kids-session" ref={panel}>
      {view === "pictures" && <ChooseWindow drawings={drawings} choose={i => {
        entered.current = true;
        setIndex(i);
        setView("paint");
      }} />}
      {view === "paint" && <ColorWindow picture={picture} drawing={drawing} update={update} show={setView} />}
      {view === "finished" && <div className="light-finished">
        <h2 tabIndex={-1}>Your window</h2>
        <div className="light-window"><GlassArt picture={picture} drawing={drawing} /></div>
        <div className="light-actions">
          <button type="button" onClick={() => setView("paint")}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M3 21Q2 15 9 14L20 2Q24 1 22 5L11 17Q10 24 3 21Z" /></svg>
            Keep Coloring
          </button>
          <button type="button" className="light-gold" onClick={() => {
            update(clearWindow(drawing.panes.length, drawing));
            setView("paint");
          }}><span aria-hidden="true">↻</span>Play Again</button>
          <button type="button" onClick={() => setView("pictures")}><WindowsIcon />Pictures</button>
          <Link to={previews.children.url}><BackPicture />Back to Games</Link>
        </div>
      </div>}
    </div>
  </ChildrenGame>;
}
