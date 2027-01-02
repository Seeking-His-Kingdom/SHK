import { useGameSession, useGameFinished } from "./useGameSession";
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { GamePage } from "./GamePage";
import { useGameFeedback } from "./useGameFeedback";
import type { AnswerFeedback } from "../shared/answerAudio";
import { relatedCards } from "./GameArt";
import { previews } from "./previews";
import { eligibleSubjects } from "./gameSubjects";
import { wordPool } from "./hangman";
import { boards, lineBetween, makePuzzle, matchLine, verseParts, versePuzzle, type Board, type Placement, type Puzzle } from "./wordGrid";
import "./word-search.css";

const topics = ["People", "Places", "Things", "Ideas", "Bible books"];
const keyVerses = "Key Verses · KJV";
const colors = ["#5fd7b7", "#ffbc65", "#c4a0ff", "#7ccaff", "#f79ead", "#b1d76b"];

export function WordSearch() {
  const { feedback, tool } = useGameFeedback();
  const [topic, setTopic] = useState("Mixed");
  const [board, setBoard] = useState<Board>(boards[0]);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [number, setNumber] = useState(0);
  const request = useRef(0);
  function settings() {
    request.current++;
    setPending(false);
    setPuzzle(null);
    setError("");
  }
  const back = useGameSession(!!puzzle || pending, settings, puzzle ? "live" : "idle");

  async function start() {
    setError("");
    let next: Puzzle | null;
    if (topic === keyVerses) {
      const token = ++request.current;
      setPending(true);
      try {
        const { default: passages } = await import("./searchVerses.json");
        if (token !== request.current) return;
        next = versePuzzle(passages, board, puzzle?.passage?.reference);
      } catch {
        if (token !== request.current) return;
        setError("Couldn’t load Key Verses. Try again or choose a different topic.");
        return;
      } finally {
        if (token === request.current) setPending(false);
      }
    } else {
      const subjects = eligibleSubjects("hangman", topic === "Mixed" ? topics : [topic]);
      next = makePuzzle(wordPool(subjects), board);
    }
    if (!next) return setError("Too few words for this grid. Try Mixed or a smaller grid.");
    setPuzzle(next);
    setNumber(number + 1);
  }

  return <GamePage title={previews.search.name} width="wide" parent={{ title: "Word Games", to: "/games/word" }}
    related={relatedCards("search")}
    help={<>
      <p>Key Verses uses passages from the King James Version via CrossWire Bible Society and eBible.org. Other topics use SHK’s Hangman list. Each puzzle uses single words of four letters or more that fit the grid. Changing settings or refreshing clears the puzzle.</p>
      <p>People’s names adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
    </>}
    instructions={<>
      <p>Drag along a word or tap its two ends. You can start at either end. Tap the same letter again to cancel. Found words stay marked, even when they cross.</p>
      <p>In Key Verses, look for the highlighted words in the passage. A repeated word only needs to be found once.</p>
      <p>Use the arrow keys to move and Enter or Space to select each end. Escape clears your selection. Hint marks the first letter of one remaining word.</p>
    </>}>
    <section className="ws-game">
      {tool}
      {puzzle ? <Play key={number} puzzle={puzzle} topic={topic} board={board} start={start} pending={pending} feedback={feedback}
        settings={back} /> :
        <div className="ws-setup">
          <h2>Find the hidden words</h2>
          <fieldset disabled={pending}><legend>Choose a topic</legend>
            {["Mixed", ...topics].map(t => <button key={t} aria-pressed={t === topic} onClick={() => { setTopic(t); setError(""); }}>{t}</button>)}
            <button className="ws-verse-topic" aria-pressed={topic === keyVerses} onClick={() => { setTopic(keyVerses); setError(""); }}>{keyVerses}</button>
          </fieldset>
          {topic === keyVerses && <p>Find the highlighted words from one Bible passage.</p>}
          <fieldset disabled={pending} className="ws-levels"><legend>Choose a grid</legend>
            {boards.map(b => <button key={b.size} aria-pressed={b === board} onClick={() => { setBoard(b); setError(""); }}>
              <strong>{b.title}</strong><span>{b.size} × {b.size} · {b.count} words</span>
              <small>{b.hint}</small>
            </button>)}
          </fieldset>
          <button className="ws-main" disabled={pending} onClick={start}>{pending ? "Loading…" : "Start puzzle"}</button>
        </div>}
      {error && <p role="alert">{error}</p>}
    </section>
  </GamePage>;
}

type Drag = { id: number; first: number; last: number | null; moved: boolean };
function Play({ puzzle, topic, board, start, settings, pending, feedback }: {
  feedback: AnswerFeedback;
  puzzle: Puzzle; topic: string; board: Board; start: () => void; settings: () => void; pending: boolean;
}) {
  const { words, letters, size, passage } = puzzle;
  const [found, setFound] = useState<Placement[]>([]);
  const [anchor, setAnchor] = useState<number | null>(null);
  const [hover, setHover] = useState<number[]>([]);
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState("Drag a word or tap its two ends.");
  const [hint, setHint] = useState<Placement | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const done = found.length === words.length;
  useGameFinished(done);
  const remaining = words.filter(p => !found.some(f => f.word === p.word));
  useLayoutEffect(() => { grid.current?.querySelector("button")?.focus(); }, []);

  function select(first: number, last: number) {
    setHover([]);
    setAnchor(null);
    const word = matchLine(puzzle, first, last);
    if (!word) {
      feedback(false);
      return setMessage("Try another line.");
    }
    if (found.some(f => f.word === word)) return setMessage(word + " is already marked.");
    feedback(true, found.length + 1 === words.length);
    setFound([...found, { word, cells: lineBetween(first, last, size) }]);
    if (word === hint?.word) setHint(null);
    setMessage("Found " + word + "!");
  }

  function tap(cell: number) {
    if (done) return;
    if (anchor === cell) {
      setAnchor(null);
      setMessage("Selection cleared.");
    } else if (anchor === null) {
      setAnchor(cell);
      setMessage("Now choose the other end.");
    } else select(anchor, cell);
  }

  function cellAt(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) * size / rect.width);
    const y = Math.floor((e.clientY - rect.top) * size / rect.height);
    return x < 0 || y < 0 || x >= size || y >= size ? null : y * size + x;
  }

  function begin(e: PointerEvent<HTMLDivElement>) {
    const first = cellAt(e);
    if (done || drag.current || first === null || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, first, last: first, moved: false };
    setHover([first]);
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (current?.id !== e.pointerId) return;
    const last = cellAt(e);
    if (last === current.last) return;
    current.last = last;
    current.moved = true;
    setHover(last === null ? [] : lineBetween(current.first, last, size));
  }

  function release(e: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (current?.id !== e.pointerId) return;
    drag.current = null;
    setHover([]);
    const last = cellAt(e);
    if (last === null) return;
    if (current.first !== last) select(current.first, last);
    else if (!current.moved) tap(last);
  }

  function keyDown(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const steps: Record<string, number> = {
      ArrowLeft: i % size ? -1 : 0, ArrowRight: i % size === size - 1 ? 0 : 1,
      ArrowUp: -size, ArrowDown: size,
    };
    if (e.key === "Escape" && anchor !== null) {
      e.stopPropagation();
      tap(anchor);
    }
    const step = steps[e.key];
    if (step === undefined) return;
    e.preventDefault();
    grid.current?.querySelectorAll("button")[i + step]?.focus();
  }

  function mark(cells: number[], color: string, key: string) {
    const first = cells[0]!, last = cells.at(-1)!;
    return <line key={key} x1={first % size + .5} x2={last % size + .5}
      y1={Math.floor(first / size) + .5} y2={Math.floor(last / size) + .5} stroke={color} />;
  }

  const preview = hover.length ? hover : anchor === null ? [] : [anchor];
  return <div className="ws-play">
    <div className="ws-caption">
      <strong>{passage ? passage.reference + " · KJV" : topic + " · " + board.title}</strong><span>{found.length} of {words.length} found</span>
    </div>
    <div className="ws-paper">
      <div className="ws-grid" ref={grid} role="group" aria-label="Letter grid" style={{ gridTemplateColumns: "repeat(" + size + ", 1fr)" }}
        onPointerDown={begin} onPointerMove={move} onPointerUp={release}
        onLostPointerCapture={e => {
          if (drag.current?.id === e.pointerId) { drag.current = null; setHover([]); }
        }}>
        <svg aria-hidden="true" viewBox={"0 0 " + size + " " + size} strokeWidth=".82" strokeLinecap="round">
          {found.map(({ word, cells }, i) => mark(cells, colors[i % colors.length]!, word))}
          {preview.length > 0 && mark(preview, "#ffdb4c", "selection")}
        </svg>
        {letters.map((letter, i) => <button key={i} aria-label={letter + ", row " + (Math.floor(i / size) + 1) + ", column " + (i % size + 1)}
          style={{ fontSize: (60 / size) + "cqi" }} tabIndex={active === i ? 0 : -1}
          aria-pressed={anchor === i} data-hint={hint?.cells[0] === i || undefined}
          onFocus={() => setActive(i)} onKeyDown={e => keyDown(e, i)}
          onClick={e => { if (e.detail === 0) tap(i); }}>{letter}</button>)}
      </div>
    </div>
    <div className="ws-side">
      <p role="status">{done ? "You found every word!" : message}</p>
      {passage ? <p className="ws-passage">{verseParts(passage.text).map((part, i) => {
        const word = part.toUpperCase();
        if (!words.some(p => p.word === word)) return part;
        const marked = found.some(p => p.word === word);
        return <mark key={i} data-found={marked || undefined} data-hint={word === hint?.word || undefined}
          aria-label={part + (marked ? ", found" : ", find this word")}>{part}</mark>;
      })}</p> : <ul>{words.map(({ word }) => {
        const index = found.findIndex(p => p.word === word);
        return <li key={word} data-found={index >= 0 || undefined} data-hint={word === hint?.word || undefined}>
          {index >= 0 && <span aria-label="Found">✓ </span>}{word}
        </li>;
      })}</ul>}
      {done ? <button className="ws-main" disabled={pending} onClick={start}>{pending ? "Loading…" : "New puzzle"}</button> :
        <button onClick={() => {
          const target = remaining[0]!;
          const cell = target.cells[0]!;
          setAnchor(null);
          setHint(target);
          setMessage(target.word + " starts in row " + (Math.floor(cell / size) + 1) + ", column " + (cell % size + 1) + ".");
        }}>Hint</button>}
      <button disabled={pending} onClick={settings}>Change settings</button>
    </div>
  </div>;
}
