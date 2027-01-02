import { GlassBar, GlassFinish, GlassReadings } from "./GlassNavigation";
import { useKidsSound } from "./KidsSounds";
import { useLayoutEffect, useRef, useState } from "react";
import { ChildrenGame, useChildrenSession, GuideHand } from "./ChildrenGame";
import { GlassArt, Motif } from "./GlassArt";
import { colors, firstOpen, matchNumber, shuffleColors, startDrawing, windowPalette, type Coloring, paintPane, undoPaint, type Drawing, type Paint } from "./glass";
import type { Picture } from "./glassScenes";
import { pictures } from "./lightCatalog";
import { previews } from "./previews";

type View = "pictures" | "paint" | "finished";

function newPage(original: Picture, mode: Coloring, shuffle: boolean, previous?: Drawing) {
  const picture = shuffle && mode !== "free" ? shuffleColors(original) : original;
  return { picture, drawing: startDrawing(picture, mode, previous) };
}

function makeBook(mode: Coloring, shuffle: boolean) {
  return pictures.map(picture => newPage(picture, mode, shuffle));
}

function makeBooks(shuffle: boolean) {
  return {
    free: makeBook("free", false),
    quick: makeBook("quick", shuffle),
    full: makeBook("full", shuffle),
    series: makeBook("series", shuffle),
  };
}

type Books = ReturnType<typeof makeBooks>;

function ChooseWindow({ pages, mode, shuffle, changeShuffle, change, choose, series }: {
  pages: Books[Coloring]; mode: Coloring; change: (mode: Coloring) => void;
  shuffle: boolean; changeShuffle: (checked: boolean) => void;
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
    {mode !== "free" &&
      <div className="light-options">
        <div className="light-levels" role="group" aria-label="Picture length">
          <button type="button" aria-pressed={mode === "quick"} onClick={() => change("quick")}>Just 5 pieces</button>
          <button type="button" aria-pressed={mode === "full"} onClick={() => change("full")}>Whole picture</button>
        </div>
        <label className="light-shuffle">
          <input type="checkbox" checked={shuffle} onChange={e => changeShuffle(e.target.checked)} />
          Shuffle Colors
        </label>
      </div>}
    <div className="light-pictures">
      {pages.map(({ picture, drawing }, i) => {
        const started = drawing.undo.length > 0;
        const complete = started && mode !== "free" && !drawing.panes.includes(null);
        return <button type="button" key={picture.name} aria-label={picture.name} onClick={() => choose(i)}>
          <GlassArt picture={picture} drawing={started ? drawing : undefined} />
          <span>{picture.name}<span aria-hidden="true" data-complete={complete || undefined}>{complete ? "✓" : "▶"}</span></span>
        </button>;
      })}
    </div>
    {mode !== "free" && <button type="button" className="light-series" onClick={series}>
      All {pictures.length === 3 ? "three" : pictures.length} pictures · {pictures.reduce((n, p) => n + p.panes.length, 0)} pieces <span aria-hidden="true">▶</span>
    </button>}
  </div>;
}

function ColorWindow({ picture, drawing, update, show, mode, number }: {
  picture: Picture; drawing: Drawing; update: (next: Drawing) => void; show: (view: View) => void;
  mode: Coloring; number: number;
}) {
  const { play } = useKidsSound();
  const numbered = mode !== "free";
  const palette = windowPalette(picture, mode);
  const nextPaint = (page: Drawing) => palette.find(sample => firstOpen(picture, page, sample) >= 0);
  const [brush, setBrush] = useState<Paint>(() => numbered ? nextPaint(drawing) ?? palette[0]! : 0);
  const brushNumber = brush === null ? null : palette.indexOf(brush) + 1;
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
      setAnnouncement("Try another piece. Look for " + brushNumber);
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
      setBrush(nextPaint(next)!);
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

  const [x, y] = picture.panes[Math.max(0, firstOpen(picture, drawing))]!.label;
  const guide = picture.panel ? [100 * (x + 19) / 398, 100 * (y + 19) / 438] :
    picture.detail === "star" ? [50, 33] : picture.detail === "sheep" ? [45, 25] : [36, 40];
  return <>
    <GlassBar reading={picture.reference} back={() => show("pictures")} hint={() => setHint(!hint)} hintPressed={hint}>
      {picture.name}{mode === "series" && <small> · {number}/{pictures.length}</small>}
    </GlassBar>
    <div className="light-workspace">
      <div className="light-stage">
        <div className="light-window">
          <GlassArt picture={picture} drawing={drawing} onFill={apply} numberedColors={numbered ? palette : undefined}
            highlight={hint ? target : undefined} />
          {hint && !numbered && <span className="light-point" style={{ left: guide[0] + "%", top: guide[1] + "%" }}><GuideHand /></span>}
        </div>
      </div>
      <div className="light-tools">
        <p>{numbered ? "Tap " + brushNumber + " on the glass" :
          hint ? (brush === null ? "Tap glass to clear it" : "Tap any piece of glass") : "Pick a color, then tap the glass"}</p>
        <div className="light-paints" data-numbered={numbered} role="group" aria-label="Paint colors">
          {palette.map((sample, index) => {
            const { name, motif } = colors[sample]!;
            const done = numbered && firstOpen(picture, drawing, sample) < 0;
            return <button type="button" key={name} className="light-paint" aria-pressed={brush === sample}
              aria-label={numbered ? (index + 1) + ", " + name : name + ", " + motif} title={name}
              disabled={done} onClick={() => { setBrush(sample); setHint(false); }}
              style={{ backgroundColor: colors[sample]![drawing.tone] }}>
              {numbered ? <b>{index + 1}</b> :
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><Motif index={sample} /></svg>}
              {(numbered ? done : brush === sample) && <span aria-hidden="true">✓</span>}
            </button>;
          })}
        </div>
        {numbered ? <strong className="light-count" role="status">{left} left</strong> :
          <div className="light-actions light-nav">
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
          </div>}
        <span className="light-voice" aria-live="polite">{announcement}</span>
      </div>
    </div>
  </>;
}

export function WindowOfLight() {
  const { stop } = useKidsSound();
  const [library, setLibrary] = useState<{ natural: Books; shuffled?: Books }>(() => ({ natural: makeBooks(false) }));
  const [shuffle, setShuffle] = useState(false);
  const [mode, setMode] = useState<Coloring>("free");
  const [view, setView] = useState<View>("pictures");
  const [index, setIndex] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const entered = useRef(false);
  useLayoutEffect(() => { if (view !== "finished") stop(); }, [view, stop]);
  // Free Color always has one shared set of drawings. The checkbox only
  // selects which numbered pictures to show, never recolors work in progress.
  const shelf = shuffle && mode !== "free" ? "shuffled" : "natural";
  const books = library[shelf]!;
  const { picture, drawing } = books[mode][index]!;
  const more = mode === "series" && index < pictures.length - 1;

  function changeShuffle(checked: boolean) {
    if (checked && !library.shuffled) setLibrary({ ...library, shuffled: makeBooks(true) });
    setShuffle(checked);
  }

  function save(pages: Books[Coloring]) {
    setLibrary({ ...library, [shelf]: { ...books, [mode]: pages } });
  }

  function update(next: Drawing) {
    save(books[mode].map((page, i) => i === index ? { picture, drawing: next } : page));
  }

  function open(selected: Coloring, i: number) {
    entered.current = true;
    setMode(selected);
    setIndex(i);
    setView(selected !== "free" && !books[selected][i]!.drawing.panes.includes(null) ? "finished" : "paint");
  }

  function again() {
    if (mode === "series") {
      save(makeBook("series", shuffle));
      setIndex(0);
    } else {
      save(books[mode].map((page, i) => i === index ? newPage(pictures[i]!, mode, shuffle, drawing) : page));
    }
    setView("paint");
  }

  useLayoutEffect(() => {
    if (!entered.current) return;
    const el = panel.current;
    const target = view !== "pictures" ? el?.querySelector("h2") : mode === "series" ?
      el?.querySelector<HTMLButtonElement>(".light-series") : el?.querySelectorAll(".light-pictures button")[index];
    if (target instanceof HTMLElement) target.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [view, index, mode]);

  const pickerMode = mode === "series" ? "full" : mode;
  const back = () => setView("pictures");
  const hasPaint = Object.values(library).some(shelf => Object.values(shelf).some(pages =>
    pages.some(page => page.drawing.undo.length > 0)));
  useChildrenSession(view !== "pictures", back, hasPaint ? "pictures" : "idle");
  return <ChildrenGame title={previews.light.name} backToPictures={view === "pictures" ? undefined : back} help={<>
    <p>Free Color lets you pick any paint. Tap a piece of glass to color it. Use the eraser or undo arrow to change it. Tap Done whenever you like.</p>
    <p>In Color by Number, tap a piece with the same number as your paint. You can pick another number anytime. A gold ring shows a match if you need help.</p>
    <p>Check Shuffle Colors to try surprise colors. Play Again gives you a new mix. Uncheck it to go back to the original colors.</p>
    <p>Finish five pieces, fill a whole picture or try all the pictures in order. The last match lights up your window!</p>
    <p>Pictures keeps your work in each mode until you leave the game. Play Again starts that activity over.</p>
  </>} parentNote={<>
    <p>Use Free Color for open-ended painting or match the numbers together. Try five pieces first, then a whole window.</p>
    <GlassReadings pictures={pictures} />
  </>}>
    <div className="light-studio kids-session" ref={panel}>
      {view === "pictures" && <GlassBar />}
      {view === "pictures" && <ChooseWindow pages={books[pickerMode]} mode={pickerMode}
        shuffle={shuffle} changeShuffle={changeShuffle}
        change={next => { entered.current = false; setMode(next); }}
        choose={i => open(pickerMode, i)} series={() => {
          const i = books.series.findIndex(page => page.drawing.panes.includes(null));
          open("series", i < 0 ? pictures.length - 1 : i);
        }} />}
      {view === "paint" && <ColorWindow picture={picture} drawing={drawing} update={update}
        mode={mode} number={index + 1} show={setView} />}
      {view === "finished" && <GlassFinish reading={picture.reference}
        message={mode !== "series" ? "Your window" : more ? picture.name + " complete!" : "All windows complete!"}
        back={back} next={more} play={more ? () => open("series", index + 1) : again}
        resume={mode === "free" ? () => setView("paint") : undefined}>
        <GlassArt picture={picture} drawing={drawing} />
      </GlassFinish>}
    </div>
  </ChildrenGame>;
}
