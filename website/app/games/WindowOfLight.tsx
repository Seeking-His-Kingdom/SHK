import { GameTool } from "./GamePage";
import { useKidsSound } from "./KidsSounds";
import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { BackPicture, ChildrenGame, GuideHand, ParentReading } from "./ChildrenGame";
import { GlassArt, Motif } from "./GlassArt";
import { colors, firstOpen, matchNumber, startDrawing, type Coloring, paintPane, undoPaint, type Drawing, type Paint } from "./glass";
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

const modes = ["free", "quick", "full", "series"] as const;

function makeBook(mode: Coloring) {
  return pictures.map(p => startDrawing(p, mode));
}

function ChooseWindow({ drawings, mode, change, choose, series }: {
  drawings: Drawing[]; mode: Coloring; change: (mode: Coloring) => void;
  choose: (i: number) => void; series: () => void;
}) {
  return <div className="light-picker">
    <div className="kids-modes" role="group" aria-label="Coloring mode">
      <button type="button" aria-pressed={mode === "free"} onClick={() => change("free")}>
        <span className="light-dots" aria-hidden="true" />Free Color
      </button>
      <button type="button" aria-pressed={mode !== "free"} onClick={() => change("full")}>
        <b aria-hidden="true">123</b> Color by Number
      </button>
    </div>
    {mode === "free" ? <h2>Choose a picture</h2> :
      <div className="light-levels" role="group" aria-label="Picture length">
        <button type="button" aria-pressed={mode === "quick"} onClick={() => change("quick")}>Just 5 pieces</button>
        <button type="button" aria-pressed={mode === "full"} onClick={() => change("full")}>Whole picture</button>
      </div>}
    <div className="light-pictures">
      {pictures.map((picture, i) => {
        const drawing = drawings[i]!;
        const started = drawing.undo.length > 0;
        return <button type="button" key={picture.name} aria-label={picture.name} onClick={() => choose(i)}>
          <GlassArt picture={picture} drawing={started ? drawing : undefined} />
          <span>{picture.name}<span aria-hidden="true">{started && mode !== "free" && !drawing.panes.includes(null) ? "✓" : "▶"}</span></span>
        </button>;
      })}
    </div>
    {mode !== "free" && <button type="button" className="light-series" onClick={series}>
      All three pictures · {pictures.reduce((n, p) => n + p.panes.length, 0)} pieces <span aria-hidden="true">▶</span>
    </button>}
  </div>;
}

function ColorWindow({ picture, drawing, update, show, mode, number }: {
  picture: Picture; drawing: Drawing; update: (next: Drawing) => void; show: (view: View) => void;
  mode: Coloring; number: number;
}) {
  const { play } = useKidsSound();
  const numbered = mode !== "free";
  const [brush, setBrush] = useState<Paint>(() => numbered ? picture.panes[firstOpen(picture, drawing)]?.sample ?? 0 : 0);
  const [hint, setHint] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const left = drawing.panes.filter(value => value === null).length;
  const last = mode !== "series" || number === pictures.length;
  const target = firstOpen(picture, drawing, brush);

  function apply(index: number) {
    if (numbered && drawing.panes[index] !== null) return;
    const next = numbered ? matchNumber(picture, drawing, index, brush) : paintPane(drawing, index, brush);
    if (numbered && next === drawing) {
      play("retry");
      setHint(true);
      setAnnouncement("Try another piece. Look for " + (brush! + 1));
      return;
    }
    setHint(false);
    update(next);
    if (numbered && !next.panes.includes(null)) {
      play(last ? "finish" : "round");
      show("finished");
      return;
    }
    if (numbered && firstOpen(picture, next, brush) < 0) {
      setBrush(picture.panes[firstOpen(picture, next)]!.sample);
    }
    if (next !== drawing && brush !== null) play("paint");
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
      <h2 tabIndex={-1}>{picture.name}{mode === "series" && <small> · {number}/{pictures.length}</small>}</h2>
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
        <GlassArt picture={picture} drawing={drawing} onFill={apply} numbered={numbered}
          highlight={hint ? target : undefined} />
        {hint && !numbered && <span className="light-point" style={{ left: guide[0] + "%", top: guide[1] + "%" }}><GuideHand /></span>}
      </div>
      <div className="light-tools">
        <p>{numbered ? "Tap a " + (brush! + 1) + " on the glass" :
          hint ? (brush === null ? "Tap glass to clear it" : "Tap any piece of glass") : "Pick a color, then tap the glass"}</p>
        <div className="light-paints" data-numbered={numbered} role="group" aria-label="Paint colors">
          {colors.map(({ name, motif }, i) => {
            if (numbered && !picture.panes.some(p => p.sample === i)) return null;
            const done = numbered && firstOpen(picture, drawing, i) < 0;
            return <button type="button" key={name} className="light-paint" aria-pressed={brush === i}
              aria-label={numbered ? (i + 1) + ", " + name : name + ", " + motif} title={name}
              disabled={done} onClick={() => { setBrush(i); setHint(false); }}
              style={{ backgroundColor: colors[i]![drawing.tone] }}>
              {numbered ? <b>{i + 1}</b> :
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><Motif index={i} /></svg>}
              {(numbered ? done : brush === i) && <span aria-hidden="true">✓</span>}
            </button>;
          })}
        </div>
        <div className="light-actions light-nav">
          <button type="button" onClick={() => show("pictures")}><WindowsIcon />Pictures</button>
          {numbered ? <span className="light-count" role="status">{left} left</span> : <>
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
            <button type="button" className="light-gold" onClick={() => { play("finish"); show("finished"); }}>
              <span aria-hidden="true">✓</span> Done
            </button>
          </>}
        </div>
        <span className="light-voice" aria-live="polite">{announcement}</span>
      </div>
    </div>
  </>;
}

export function WindowOfLight() {
  const { stop } = useKidsSound();
  const [books, setBooks] = useState(() => Object.fromEntries(modes.map(m => [m, makeBook(m)])) as Record<Coloring, Drawing[]>);
  const [mode, setMode] = useState<Coloring>("free");
  const [view, setView] = useState<View>("pictures");
  const [index, setIndex] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const entered = useRef(false);
  useLayoutEffect(() => { if (view !== "finished") stop(); }, [view, stop]);
  const picture = pictures[index]!;
  const drawing = books[mode][index]!;
  const more = mode === "series" && index < pictures.length - 1;

  function update(next: Drawing) {
    setBooks(old => ({ ...old, [mode]: old[mode].map((d, i) => i === index ? next : d) }));
  }

  function open(selected: Coloring, i: number) {
    entered.current = true;
    setMode(selected);
    setIndex(i);
    setView(selected !== "free" && !books[selected][i]!.panes.includes(null) ? "finished" : "paint");
  }

  function again() {
    if (mode === "series") {
      setBooks(old => ({ ...old, series: makeBook("series") }));
      setIndex(0);
    } else {
      update(startDrawing(picture, mode, drawing));
    }
    setView("paint");
  }

  useLayoutEffect(() => {
    if (!entered.current) return;
    const el = panel.current;
    const target = view !== "pictures" ? el?.querySelector("h2") : mode === "series" ?
      el?.querySelector<HTMLButtonElement>(".light-series") : el?.querySelectorAll(".light-pictures button")[index];
    if (target instanceof HTMLElement) target.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [view, index, mode]);

  const pickerMode = mode === "series" ? "full" : mode;
  return <ChildrenGame title={previews.light.name} help={<>
    <p>Free Color lets you pick any paint. Tap a piece of glass to color it. Use the eraser or undo arrow to change it. Tap Done whenever you like.</p>
    <p>In Color by Number, tap a piece with the same number as your paint. You can pick another number anytime. A gold ring shows a match if you need help.</p>
    <p>Finish five pieces, fill a whole picture or try all three in order. The last match lights up your window!</p>
    <p>Pictures keeps your work in each mode until you leave the game. Play Again starts that activity over.</p>
  </>} parentNote={<>
    <p>Use Free Color for open-ended painting or match the numbers together. Try five pieces first, then a whole window.</p>
    <ul className="light-readings">{pictures.map(picture => <li key={picture.name}>
      <strong>{picture.name}</strong>
      <ParentReading source={picture.reference} />
    </li>)}</ul>
  </>}>
    <div className="light-studio kids-session" ref={panel}>
      {view === "pictures" && <ChooseWindow drawings={books[pickerMode]} mode={pickerMode}
        change={next => { entered.current = false; setMode(next); }}
        choose={i => open(pickerMode, i)} series={() => {
          const i = books.series.findIndex(d => d.panes.includes(null));
          open("series", i < 0 ? pictures.length - 1 : i);
        }} />}
      {view === "paint" && <ColorWindow picture={picture} drawing={drawing} update={update}
        mode={mode} number={index + 1} show={setView} />}
      {view === "finished" && <div className="light-finished">
        <h2 tabIndex={-1}>{mode !== "series" ? "Your window" : more ? picture.name + " complete!" : "All three windows!"}</h2>
        <div className="light-window"><GlassArt picture={picture} drawing={drawing} /></div>
        <div className="light-actions">
          {mode === "free" && <button type="button" onClick={() => setView("paint")}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M3 21Q2 15 9 14L20 2Q24 1 22 5L11 17Q10 24 3 21Z" /></svg>
            Keep Coloring
          </button>}
          {more ? <button type="button" className="light-gold" onClick={() => open("series", index + 1)}>Next Picture <span aria-hidden="true">▶</span></button> :
            <button type="button" className="light-gold" onClick={again}><span aria-hidden="true">↻</span>Play Again</button>}
          <button type="button" onClick={() => setView("pictures")}><WindowsIcon />Pictures</button>
          <Link to={previews.children.url}><BackPicture />Back to Games</Link>
        </div>
      </div>}
    </div>
  </ChildrenGame>;
}
