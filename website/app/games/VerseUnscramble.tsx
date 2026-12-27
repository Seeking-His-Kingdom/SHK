import { useRef, useState } from "react";
import { matches, moveTile, reference, shuffledIds, tokens, type Passage } from "./versePuzzle";
import "./verse-unscramble.css";

type Puzzle = { passage: Passage; words: string[]; order: number[] };
export function VerseUnscramble({ passages, edition }: { passages: Passage[]; edition: string }) {
  const [puzzle,setPuzzle] = useState<Puzzle>();
  const [line,setLine] = useState<number[]>([]);
  const [moving,setMoving] = useState<number>();
  const [hint,setHint] = useState(0);
  const [remaining,setRemaining] = useState<number[]>([]);
  const panel = useRef<HTMLElement>(null);
  const dragged = useRef<number | null>(null);

  function start(replay = false) {
    let passage = puzzle?.passage;
    if (!replay || !passage) {
      const ids = passages.map((_,i)=>i);
      const pool = remaining.length ? remaining : ids.filter(i=>ids.length===1 || passages[i]!==passage);
      const next = pool[Math.floor(Math.random()*pool.length)]!;
      setRemaining((remaining.length ? remaining : ids).filter(i=>i!==next));
      passage = passages[next]!;
    }
    const words = tokens(passage.text);
    setPuzzle({passage, words, order:shuffledIds(words)});
    setLine([]);
    setMoving(undefined);
    setHint(0);
    requestAnimationFrame(()=>panel.current?.querySelector("h2")?.focus());
  }

  if (!puzzle) return <section ref={panel} className="verse-game">
    <h2>Rebuild the verse</h2>
    <p>{edition} · {passages.length} puzzles</p>
    <button className="verse-main" onClick={()=>start()}>Start round</button>
  </section>;

  const { passage, words, order } = puzzle;
  const solved = matches(words,line);
  const full = line.length===words.length;
  const index = moving === undefined ? -1 : line.indexOf(moving);
  const bank = order.filter(id=>!line.includes(id));
  function update(next: number[]) {
    setLine(next);
    if (matches(words,next)) requestAnimationFrame(()=>panel.current?.querySelector("h2")?.focus());
  }
  function move(id: number, at: number) {
    update(moveTile(line,id,at));
    setMoving(id);
  }
  function tile(id: number, position?: number) {
    const placed = position !== undefined;
    return <button key={id} draggable
      aria-pressed={placed && moving!==undefined ? id===moving : undefined}
      onDragStart={e=>{dragged.current=id;e.dataTransfer.setData("text/plain",String(id));}}
      onDragEnd={()=>{dragged.current=null;}}
      onDragOver={e=>{if(placed) e.preventDefault();}}
      onDrop={e=>{
        if (position===undefined || dragged.current===null) return;
        e.preventDefault();
        e.stopPropagation();
        move(dragged.current,position);
        dragged.current=null;
      }}
      onKeyDown={e=>{
        if (position===undefined || !["ArrowLeft","ArrowRight"].includes(e.key)) return;
        e.preventDefault();
        move(id,position+(e.key==="ArrowLeft"?-1:1));
      }}
      onClick={()=>{
        if (!placed) { setMoving(undefined); update([...line,id]); }
        else if (moving!==undefined) setMoving(id);
        else update(line.filter(n=>n!==id));
      }}>{words[id]}</button>;
  }
  return <section ref={panel} className="verse-game">
    {solved ? <>
      <h2 tabIndex={-1}>Verse complete!</h2>
      <blockquote>{passage.text}</blockquote>
      <strong>{reference(passage,3)} · {edition}</strong>
      <button className="verse-main" onClick={()=>start()}>Next verse</button>
      <button onClick={()=>start(true)}>Play again</button>
    </> : <>
      <div className="verse-heading">
        <h2 tabIndex={-1}>{reference(passage,hint) || edition}</h2>
        {hint===3 ? <small>{edition}</small> : <button onClick={()=>setHint(hint+1)}>
          {["Show book","Show chapter","Show verse"][hint]}
        </button>}
      </div>
      <small role="status">{line.length} of {words.length} words · {full ? "Check the order" :
        moving!==undefined ? "Select a word to move" : line.length ? "Tap a placed word to return it" : "Choose the first word"}</small>
      <div className="verse-tray verse-line" role="group" aria-label="Your verse"
        onDragOver={e=>e.preventDefault()} onDrop={e=>{
          e.preventDefault();
          if(dragged.current!==null) move(dragged.current,line.length);
          dragged.current=null;
        }}>
        {line.map((id,i)=>tile(id,i))}
      </div>
      <div className="verse-tools">
        {moving===undefined ? <>
          <button disabled={line.length<2} onClick={()=>setMoving(line.at(-1))}>Reorder</button>
          <button disabled={!line.length} onClick={()=>setLine([])}>Clear</button>
        </> : <>
          <button aria-label="Move left" disabled={index<=0} onClick={()=>move(moving,index-1)}>←</button>
          <button onClick={()=>setMoving(undefined)}>Done</button>
          <button aria-label="Move right" disabled={index>=line.length-1} onClick={()=>move(moving,index+1)}>→</button>
        </>}
      </div>
      {!!bank.length && <div className="verse-tray verse-bank" role="group" aria-label="Word bank">
        {bank.map(id=>tile(id))}
      </div>}
      <button onClick={()=>start()}>Skip verse</button>
    </>}
  </section>;
}
