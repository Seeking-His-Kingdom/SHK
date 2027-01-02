import { useGameFinished, useGameSession } from "./useGameSession";
import { memo, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { GamePage } from "./GamePage";
import { useGameFeedback } from "./useGameFeedback";
import type { AnswerFeedback } from "../shared/answerAudio";
import { relatedCards } from "./GameArt";
import { previews } from "./previews";
import {
  compareNames, comparisonDone, entriesFor, guessName, newComparison, newLine, nextComparison, placeName,
  type Entry, type Length, type Pool,
} from "./mostMentionedRound";
import "./most-mentioned.css";

const modes = [
  { name: "Ranked List", hint: "Fill the rankings by guessing names in any order.", icon: "M4 5h1m4 0h11M4 12h1m4 0h8M4 19h1m4 0h5" },
  { name: "Which Appears More?", hint: "Choose the more frequent name in each pair.", icon: "M3 20h18M5 17V9h5v8m4 0V4h5v13" },
  { name: "Higher or Lower", hint: "Compare each new name with the previous one.", icon: "M7 20V4m-5 5 5-5 5 5m5-5v16m-5-5 5 5 5-5" },
  { name: "Build the Line", hint: "Place each name in order from most to fewest mentions.", icon: "M4 4h16M4 20h16M9 12h6m-3-3v6" },
] as const;
type Mode = (typeof modes)[number]["name"];
const pools: Pool[] = [25, 50, 100, "All"];
const lengths: Length[] = [5, 10, 20, "Streak", "Endless"];
const format = (n: number) => n.toLocaleString("en-US");
const mentions = (n: number) => format(n) + (n === 1 ? " mention" : " mentions");

export function MostMentioned() {
  return <GamePage width="wide" title={previews.mentioned.name} parent={{ title: "Quiz Games", to: "/games/quiz" }}
    related={relatedCards("mentioned")}
    help={<>
      <p>Every round uses the King James Version (KJV), whatever your reading preference. Each written use of a personal name counts, even twice in one verse.</p>
      <p>All the Josephs share a total. Jacob and Israel are separate names. Israel counts for Jacob, but not for the nation. We include the namesake in “city of David” and “house of David.”</p>
      <p>Equal counts share a rank. Top 100 includes all four names tied for 100th. These playtest counts are still under review.</p>
      <p>KJV via CrossWire Bible Society and eBible.org. SHK adapted <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> to identify personal names and recalculate counts.</p>
    </>}
    instructions={<>
      <p><strong>Ranked List</strong> shows the number of mentions on the right. Type any name and tap Guess. You can leave out hyphens and type ae for æ. Choose End round to reveal any missing names.</p>
      <p><strong>Which Appears More?</strong> Pick the name with more mentions.</p>
      <p><strong>Higher or Lower</strong> asks whether the second name appears more or less often than the first. The second name stays for your next comparison.</p>
      <p>Comparisons skip ties. Choose a fixed number of questions, Streak to play until a miss, or Endless to keep going.</p>
      <p><strong>Build the Line</strong> starts with two names. Tap a plus sign to place each new name. Either side of a tie works. After a miss, the name moves to its correct spot. Use up your strikes and the round ends.</p>
      <p>Leaving or refreshing clears the round.</p>
    </>}>
    <Play />
  </GamePage>;
}

function Options<T extends string | number>({ title, items, value, select, label = String }: {
  title: string; items: T[]; value: T; select: (v: T) => void; label?: (v: T) => string;
}) {
  return <fieldset className="mm-options"><legend>{title}</legend>
    <div>{items.map(v => <button key={v} aria-pressed={v === value} onClick={() => select(v)}>{label(v)}</button>)}</div>
  </fieldset>;
}

function Play() {
  const { feedback, tool } = useGameFeedback();
  const [mode, setMode] = useState<Mode>("Ranked List");
  const [pool, setPool] = useState<Pool>(25);
  const [length, setLength] = useState<Length>(10);
  const [lives, setLives] = useState(3);
  const [run, setRun] = useState(0);
  const [ended, setEnded] = useState(false);
  const board = useRef<HTMLElement>(null);
  const confirm = useRef<HTMLDialogElement>(null);
  const entries = entriesFor(pool);
  const size = format(entries.length);
  const list = mode === "Ranked List";
  const build = mode === "Build the Line";
  const start = () => { setEnded(false); setRun(n => n + 1); };
  const reset = () => { setRun(0); setEnded(false); };
  useGameSession(run > 0, reset);
  const moveToGame = () => requestAnimationFrame(() => {
    const el = board.current;
    if (!el) return;
    (el.querySelector("input") ?? el.querySelector("h2"))?.focus({ preventScroll: true });
    if (el.getBoundingClientRect().bottom > window.innerHeight - 60 || el.getBoundingClientRect().top < 60) {
      el.scrollIntoView({ block: "start" });
    }
  });
  const replay = <div className="mm-actions">
    <button className="mm-primary" onClick={() => { start(); moveToGame(); }}>Play again</button>
    <button onClick={() => { reset(); moveToGame(); }}>Change settings</button>
  </div>;
  const controls = { entries, ended, replay, feedback,
    exit: <button className="mm-end" onClick={() => confirm.current?.showModal()}>End round</button> };
  return <section className="mm" ref={board} aria-label="Most Mentioned">
    {tool}
    {run === 0 ? <div className="mm-setup">
      <div><p className="mm-kicker">King James Version</p><h2 tabIndex={-1}>Choose a mode</h2></div>
      <div className="mm-modes">{modes.map(item =>
        <button key={item.name} aria-pressed={mode === item.name} onClick={() => setMode(item.name)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={item.icon}/></svg>
          {item.name}
        </button>)}</div>
      <p aria-live="polite">{modes.find(item => item.name === mode)!.hint}</p>
      <Options title="Name pool" items={pools} value={pool} select={setPool}
        label={n => n === "All" ? n : "Top " + n} />
      {pool === 100 && <small>103 names including ties</small>}
      {build ? <Options title="Strikes" items={[1,3]} value={lives} select={setLives}
        label={n => n === 1 ? "One miss" : "Three misses"} /> :
        !list && <Options title="Questions" items={lengths} value={length} select={setLength} />}
      <button className="mm-primary" onClick={() => { start(); moveToGame(); }}>
        {list ? "Guess " + size + " names" : "Start round"}
      </button>
    </div> : list ? <Ranked key={run} {...controls} /> :
      build ? <Build key={run} {...controls} lives={lives} /> :
      <Compare key={run} {...controls} chain={mode === "Higher or Lower"} length={length} />}
    <dialog ref={confirm} aria-label="End round">
      <h2>End this round?</h2>
      <p>{list ? "Reveal the remaining names and see your score." : "Finish now and see your score."}</p>
      <div className="mm-actions">
        <button onClick={() => confirm.current?.close()}>Keep playing</button>
        <button className="mm-primary" onClick={() => { confirm.current?.close(); setEnded(true); moveToGame(); }}>
          {list ? "Reveal answers" : "Finish round"}
        </button>
      </div>
    </dialog>
  </section>;
}

type Controls = { entries: Entry[]; ended: boolean; exit: ReactNode; replay: ReactNode; feedback: AnswerFeedback };

function Header({ title, status, exit }: { title: string; status: string; exit?: ReactNode }) {
  return <div className="mm-header">
    <div><h2 tabIndex={-1}>{title}</h2><p>{status}</p></div>{exit}
  </div>;
}

// Move just the list. Scrolling the entire page here can dismiss a phone keyboard.
function centerRow(container: HTMLDivElement | null) {
  const row = container?.querySelector<HTMLElement>("[data-latest]");
  if (container && row) container.scrollTop = row.offsetTop - (container.clientHeight - row.offsetHeight) / 2;
}

const RankRow = memo(function RankRow({ entry, found, finished, latest }: {
  entry: Entry; found: boolean; finished: boolean; latest: boolean;
}) {
  return <div className={"mm-row" + (found ? " mm-found" : finished ? " mm-missing" : "")}
    data-latest={latest || undefined} role="listitem">
    <span className="mm-rank">{entry.rank}.</span>
    {found || finished ? <strong>{entry.name}</strong> : <span className="mm-space" aria-label="Unsolved" />}
    {found && <span className="mm-check" aria-label="Found">✓</span>}
    <span className="mm-number">{format(entry.mentions)}</span>
  </div>;
});

function Ranked({ entries, ended, exit, replay, feedback }: Controls) {
  const [found, setFound] = useState(new Set<string>());
  const [result, setResult] = useState<ReturnType<typeof guessName>>();
  const input = useRef<HTMLInputElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const done = ended || found.size === entries.length;
  useGameFinished(done);
  function mark(name: string) {
    setFound(new Set(found).add(name));
    feedback(true, found.size + 1 === entries.length);
  }
  const variant = result && "variant" in result ? result.variant : undefined;
  const latest = result?.status === "found" || result?.status === "repeat" ? result.entry : null;
  useLayoutEffect(() => {
    if (done) {
      if (grid.current) grid.current.scrollTop = 0;
      grid.current?.closest(".mm")?.querySelector("h2")?.focus();
    } else centerRow(grid.current);
  }, [result, done]);

  const message = result?.status === "found" ? result.entry.name + " · #" + result.entry.rank + " · " + mentions(result.entry.mentions) :
    result?.status === "repeat" ? result.entry.name + " is already on your list." :
    result?.status === "outside" ? result.entry.name + " ranks #" + result.entry.rank + ", outside this round." :
    result?.status === "unknown" ? "No match. Try a KJV spelling." : "Enter a name in any order.";
  return <>
    <Header title={ended ? "Round complete" : done ? "You found them all!" : "Ranked List"}
      status={format(found.size) + " of " + format(entries.length) + " found"} exit={!done && exit} />
    <progress value={found.size} max={entries.length} aria-label="Names found" />
    {!done ? <div className="mm-guess">
      <form onSubmit={e => {
        e.preventDefault();
        const field = input.current!;
        const answer = guessName(field.value, entries, found);
        if (answer.status === "found") mark(answer.entry.name);
        else if (answer.status === "unknown" || answer.status === "outside") feedback(false);
        setResult(answer);
        field.focus({ preventScroll: true });
        if (answer.status === "unknown") field.select();
        else field.value = "";
      }}>
        <input ref={input} type="text" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={60}
          placeholder="Type a name" aria-label="KJV name" enterKeyHint="go" />
        <button className="mm-primary">Guess</button>
      </form>
      <p role="status" className={result?.status === "found" ? "mm-good" : result && result.status !== "empty" ? "mm-bad" : ""}>{message}</p>
      {variant && <button onClick={() => {
        mark(variant.name);
        setResult({ status: "found", entry: variant, variant: undefined });
        input.current?.focus({ preventScroll: true });
      }}>Add spelling “{variant.name}”</button>}
    </div> : replay}
    <div className="mm-caption"><span>Rank &amp; name</span><span>KJV mentions</span></div>
    <div className="mm-grid" ref={grid} role="list" tabIndex={0} aria-label="Ranked names and mentions">
      {entries.map(row => <RankRow key={row.name} entry={row} found={found.has(row.name)} finished={done} latest={!done && latest === row} />)}
    </div>
  </>;
}

function Compare({ entries, ended, replay, exit, chain, length, feedback }: Controls & { chain: boolean; length: Length }) {
  const [q, setQ] = useState(() => newComparison(entries, chain, length));
  const [first, second] = q.names;
  const done = ended || comparisonDone(q);
  useGameFinished(done);
  const answered = q.picked !== null;
  const winner = first.mentions > second.mentions ? 0 : 1;
  const correct = q.picked === winner;
  function pick(index: 0 | 1) {
    const next = compareNames(q, index);
    if (next !== q) feedback(index === winner, comparisonDone(next));
    setQ(next);
  }
  const area = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (answered || done) area.current?.querySelector<HTMLButtonElement>(".mm-primary")?.focus({ preventScroll: true });
    else if (q.attempts) area.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [answered, done, q.attempts]);
  const summary = q.correct + " of " + q.attempts + " correct · Best streak " + q.best;
  const counter = typeof length === "number" ?
    (q.attempts + Number(!answered)) + " of " + length + " · " + q.correct + " correct" :
    "Streak " + q.streak + " · " + q.correct + " of " + q.attempts + " correct";
  const tally = (row: Entry) => <><strong>{row.name}</strong><span>{mentions(row.mentions)}</span></>;
  return <div className="mm-compare">
    <Header title={done ? length === "Streak" && !ended ? "Streak over" : "Round complete" :
      chain ? "Higher or Lower" : "Which Appears More?"} status={done ? summary : counter} exit={!done && exit} />
    <div className="mm-question" ref={area}>
      {answered ? <>
        <div role="status" className={correct ? "mm-good" : "mm-bad"}>
          {correct ? "Correct!" : "Not quite."} {q.names[winner].name} appears more often.
        </div>
        <div className="mm-pair">{q.names.map((row, i) =>
          <div key={row.name} className={i === winner ? "mm-winner" : "mm-other"}>
            {tally(row)}<small>{i === q.picked ? "Your pick" : i === winner ? "More mentions" : "Fewer mentions"}</small>
          </div>)}</div>
      </> : !done && (chain ? <>
        <div className="mm-base">{tally(first)}</div>
        <p>Does <strong>{second.name}</strong> appear more or less often?</p>
        <div className="mm-pair">
          <button onClick={() => pick(1)}>↑ Higher</button>
          <button onClick={() => pick(0)}>↓ Lower</button>
        </div>
      </> : <>
        <p>Which name appears more often in the KJV?</p>
        <div className="mm-pair mm-picks">
          <button onClick={() => pick(0)}>{first.name}</button>
          <button onClick={() => pick(1)}>{second.name}</button>
        </div>
      </>)}
      {done ? replay : answered && <button className="mm-primary" onClick={() => setQ(nextComparison(q))}>Next pair</button>}
    </div>
  </div>;
}

function Build({ entries, lives, ended, exit, replay, feedback }: Controls & { lives: number }) {
  const [round, setRound] = useState(() => newLine(entries, lives));
  const { deck, line, last, score } = round;
  const done = ended || !round.lives || !deck.length;
  useGameFinished(done);
  const area = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (last) centerRow(list.current);
    if (done || last) area.current?.querySelector<HTMLButtonElement>(".mm-primary")?.focus({ preventScroll: true });
    else if (line.length > 2) {
      if (list.current) list.current.scrollTop = 0;
      list.current?.querySelector("button")?.focus({ preventScroll: true });
    }
  }, [last, done, line.length]);
  const insert = (slot: number) => {
    const before = line[slot - 1]?.name;
    const after = line[slot]?.name;
    const place = !before ? "before " + after : !after ? "after " + before : "between " + before + " and " + after;
    return !last && !done && <button aria-label={"Place " + deck[0]!.name + " " + place}
      onClick={() => {
        const next = placeName(round, slot);
        if (next !== round && next.last) feedback(next.last.right, !next.deck.length);
        setRound(next);
      }}>+</button>;
  };
  return <div className="mm-build" ref={area}>
    <Header title={!done ? "Build the Line" : !round.lives ? "Out of strikes" : "Round complete"}
      status={done ? score + " of " + (line.length - 2) + " placed correctly" :
        score + " correct · " + round.lives + (round.lives === 1 ? " strike left" : " strikes left")} exit={!done && exit} />
    {last ? <p role="status" className={last.right ? "mm-good" : "mm-bad"}>
      {last.right ? "Correct! " : "Correct position shown. "}{last.entry.name} · {mentions(last.entry.mentions)}
    </p> : !done && <p>Where does <strong>{deck[0]!.name}</strong> go?</p>}
    {done ? replay : last && <button className="mm-primary" onClick={() => setRound({ ...round, last: null })}>Next name</button>}
    <div className="mm-caption"><span>Most to fewest</span><span>KJV mentions</span></div>
    <div className="mm-line" ref={list} role="group" aria-label="Names in order" tabIndex={0}>
      {line.map((row, index) => <div key={row.name}>
        {insert(index)}
        <div className="mm-row" data-latest={last?.entry === row || undefined}>
          <strong>{row.name}</strong><span className="mm-number">{format(row.mentions)}</span>
        </div>
      </div>)}
      {insert(line.length)}
    </div>
  </div>;
}
