import { useGameSession } from "./useGameSession";
import { useMemo, useRef, useState } from "react";
import { useVerseDrag } from "./useVerseDrag";
import { useGameFeedback } from "./useGameFeedback";
import { dropTile, matches, moveTile, reference, shuffledIds, tokens, type Passage } from "./versePuzzle";
import { createDeck, difficulties, selections, editionChoices, editionDetails, supportsKeys, type Difficulty, type Edition, type Selection, type Source } from "./verseSelections";
import { TranslationPicker } from "../shared/TranslationPicker";
import { readPuzzle, useStartingEdition } from "./verseLibrary";
import "./verse-unscramble.css";

type Puzzle = { passage: Passage; words: string[]; order: number[] };
const sources: Source[] = ["Key Verses","All Verses"];

const hintSteps = ["Reveal book","Reveal chapter","Reveal verse"];

function hintSummary(count: number) {
  return count===0 ? "No hints used" : count===1 ? "1 hint used" : count+" hints used";
}

export function VerseUnscramble() {
  const { feedback, tool } = useGameFeedback();
  const initial = useStartingEdition();
  const [edition,setEdition] = useState<Edition>(initial);
  const [preferredSource,setSource] = useState<Source>("Key Verses");
  const keysAvailable = supportsKeys(edition);
  const source = keysAvailable ? preferredSource : "All Verses";
  const [difficulty,setDifficulty] = useState<Difficulty>("All");
  const pool = useMemo(()=>selections(edition,source,difficulty),[edition,source,difficulty]);
  const draw = useRef<ReturnType<typeof createDeck> | null>(null);
  const [loading,setLoading] = useState(false);
  const [retry,setRetry] = useState<Selection>();
  const request = useRef(0);
  const [puzzle,setPuzzle] = useState<Puzzle>();
  const [line,setLine] = useState<number[]>([]);
  const [moving,setMoving] = useState<number>();
  const [hint,setHint] = useState(0);
  const panel = useRef<HTMLElement>(null);
  const [revealed,setRevealed] = useState(false);
  const {short:label,language} = editionDetails[edition];
  const rtl = language==="he";
  const stepRight = rtl ? -1 : 1;
  const reading = {lang:language, dir:rtl?"rtl":"ltr"};

  const { tray, preview, tileEvents } = useVerseDrag(rtl, (id, gap) => {
    if (!puzzle || revealed || loading) return;
    const next = dropTile(line, id, gap);
    update(next);
    if (moving !== undefined) setMoving(id);
  });

  function update(next: number[]) {
    if (!puzzle || next === line) return;
    setLine(next);
    if (matches(puzzle.words, next)) {
      feedback(true, true);
      focusTitle();
    } else if (line.length < puzzle.words.length && next.length === puzzle.words.length) {
      feedback(false);
    }
  }

  function focusTitle() {
    requestAnimationFrame(()=>panel.current?.querySelector("h2")?.focus());
  }

  function settings() {
    request.current++;
    draw.current=null;
    setRetry(undefined);
    setLoading(false);
    setPuzzle(undefined);
    focusTitle();
  }

  const solved = !!puzzle && matches(puzzle.words, line);
  const back = useGameSession(!!puzzle || loading || !!retry, settings,
    puzzle && !solved && !revealed ? "live" : "idle");

  function play(passage: Passage) {
    const words=tokens(passage.text);
    setPuzzle({passage,words,order:shuffledIds(words)});
    setLine([]);
    setMoving(undefined);
    setHint(0);
    setRevealed(false);
    focusTitle();
  }

  async function start() {
    if (loading || !pool.length) return;
    const current=++request.current;
    draw.current??=createDeck(pool);
    const selected=retry??draw.current();
    setLoading(true);
    setRetry(undefined);
    try {
      const passage=await readPuzzle(edition,selected.id);
      if (current!==request.current) return;
      if (tokens(passage.text).length!==selected.count) throw new Error("Verse text changed");
      play(passage);
    } catch {
      if (current===request.current) {
        setRetry(selected);
        focusTitle();
      }
    } finally {
      if (current===request.current) setLoading(false);
    }
  }

  if (loading || retry) return <section className="verse-game" ref={panel}>
    {tool}
    <h2 tabIndex={-1} role="status">{loading ? "Finding a verse…" : "Couldn’t load this verse"}</h2>
    {retry && <button className="verse-main" onClick={()=>void start()}>Try again</button>}
    <button onClick={settings}>Change settings</button>
  </section>;

  if (!puzzle) return <section ref={panel} className="verse-game verse-setup">
    {tool}
    <h2 tabIndex={-1}>Rebuild the verse</h2>
    <fieldset>
      <legend>Choose verses</legend>
      <div className="verse-choices">
        {sources.map(option=><button key={option} aria-pressed={option===source}
          disabled={!keysAvailable && option==="Key Verses"} onClick={()=>setSource(option)}>{option}</button>)}
      </div>
      {!keysAvailable && <small className="verse-coverage" role="status">All Verses only while we verify the Key Verse references for this edition.</small>}
    </fieldset>
    <TranslationPicker editions={editionChoices} value={edition} onChange={id=>setEdition(id as Edition)} />
    <fieldset className="verse-difficulty">
      <legend>Difficulty · words per puzzle</legend>
      <div className="verse-choices">
        {(Object.keys(difficulties) as Difficulty[]).map(level=><button key={level}
          aria-pressed={level===difficulty} onClick={()=>setDifficulty(level)}>
          {level} <small>{difficulties[level].join("–")}</small>
        </button>)}
      </div>
    </fieldset>
    <p role="status">{pool.length ? pool.length.toLocaleString("en-US")+" "+(pool.length===1?"puzzle":"puzzles")+" available" :
      "No verses fit these settings. Try another difficulty."}</p>
    <button className="verse-main" disabled={!pool.length} onClick={()=>void start()}>Start round</button>
  </section>;

  const { passage, words, order } = puzzle;
  const full = line.length===words.length;
  const index = moving === undefined ? -1 : line.indexOf(moving);
  const bank = order.filter(id=>!line.includes(id));
  function move(id: number, at: number) {
    update(moveTile(line,id,at));
    setMoving(id);
  }
  function tile(id: number, position?: number) {
    const placed = position !== undefined;
    const target = preview?.target;
    return <button key={id}
      aria-pressed={placed && moving!==undefined ? id===moving : undefined}
      data-dragging={preview?.id===id || undefined}
      data-insert={target && target.anchor===position ? target.side : undefined}
      onKeyDown={e=>{
        if (position===undefined || !["ArrowLeft","ArrowRight"].includes(e.key)) return;
        e.preventDefault();
        move(id,position+(e.key==="ArrowLeft"?-stepRight:stepRight));
      }}
      {...tileEvents(id,()=>{
        if (!placed) { setMoving(undefined); update([...line,id]); }
        else if (moving!==undefined) setMoving(id);
        else update(line.filter(n=>n!==id));
      })}>{words[id]}</button>;
  }
  return <section ref={panel} className="verse-game">
    {tool}
    {solved || revealed ? <>
      <h2 tabIndex={-1}>{revealed ? "Verse revealed" : "Verse complete!"}</h2>
      <blockquote {...reading}>{passage.text}</blockquote>
      <strong>{reference(passage,3)} · {label}</strong>
      {!revealed && <small className="verse-hint-summary">{hintSummary(hint)}</small>}
      <button className="verse-main" onClick={()=>void start()}>Next verse</button>
      <button onClick={()=>play(passage)}>Play again</button>
      <button onClick={settings}>Change settings</button>
    </> : <>
      <div className="verse-heading">
        <div className="verse-progress" aria-live="polite" aria-atomic="true">
          <h2 tabIndex={-1}>{reference(passage,hint) || label}</h2>
          <span className="verse-meter" aria-hidden="true">
            {hintSteps.map((step,i)=><i key={step} data-revealed={hint>i}/>)}
          </span>
          <small>{hintSummary(hint)}</small>
        </div>
        {hint<hintSteps.length ? <button className="verse-hint" onClick={()=>{
          if (hint===hintSteps.length-1) focusTitle();
          setHint(hint+1);
        }}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none"
            stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M9 17c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8zM9 20h6m-5 2h4M12 17v-6m-2-2 2 2 2-2"/>
          </svg>
          <span><small>Hint {hint+1} of 3</small>{hintSteps[hint]}</span>
        </button> : <strong className="verse-revealed">{label} · All hints revealed</strong>}
      </div>
      <small role="status">{line.length} of {words.length} words · {full ? "Check the order" :
        moving!==undefined ? "Select a word to move" : line.length ? "Tap a placed word to return it" : "Choose the first word"}</small>
      {preview && <span {...reading} aria-hidden="true" className="verse-drag"
        style={{
          top: preview.y - 22,
          transform: `translate(clamp(0px, ${preview.x}px - 50%, ${preview.width}px - 100%), -100%)`,
        }}>
        {words[preview.id]}
      </span>}
      <div {...reading} ref={tray} className="verse-tray verse-line" role="group" aria-label="Your verse"
        data-target={preview?.target ? true : undefined}>
        {line.map((id,i)=>tile(id,i))}
      </div>
      <div className="verse-tools">
        {moving===undefined ? <>
          <button disabled={line.length<2} onClick={()=>setMoving(line.at(-1))}>Reorder</button>
          <button disabled={!line.length} onClick={()=>setLine([])}>Clear</button>
        </> : <>
          <button aria-label="Move left" disabled={rtl?index>=line.length-1:index<=0} onClick={()=>move(moving,index-stepRight)}>←</button>
          <button onClick={()=>setMoving(undefined)}>Done</button>
          <button aria-label="Move right" disabled={rtl?index<=0:index>=line.length-1} onClick={()=>move(moving,index+stepRight)}>→</button>
        </>}
      </div>
      {!!bank.length && <div {...reading} className="verse-tray verse-bank" role="group" aria-label="Word bank">
        {bank.map(id=>tile(id))}
      </div>}
      <div className="verse-actions">
        <button onClick={back}>Settings</button>
        <button onClick={()=>{ setRevealed(true); focusTitle(); }}>Give Up</button>
      </div>
    </>}
  </section>;
}
