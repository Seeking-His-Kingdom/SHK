import { useTimerSound } from "./useTimerSound";
import { useEffect, useRef, useState } from "react";
import { usePreviewLocation } from "../shared/site-map/current";
import { HubPage } from "../shared/HubPage";
import { previews } from "./previews";
import { GamePage } from "./GamePage";
import { books, choose, unplace, startRound, prompts, answer, startChallenge, scopes, allBooks, type Challenge, type Mode, type Round } from "./bookOrder";
import "./book-order.css";
import { MostMentioned } from "./MostMentioned";
import { Scriptle } from "./Scriptle";
import { TriviaGame } from "./TriviaGame";

const parent = { title: "Quiz Games", to: "/games/quiz" };
const preview = previews.order;
const games = [preview, previews.trivia, previews.scriptle, previews.mentioned];
const descriptions = {
  "Build the Line": "Find the right spot for each new book.",
  Unscramble: "Pick the books in order from a shuffled set.",
  ...prompts,
};
type Game = Mode | Challenge;
const modes = Object.keys(descriptions) as Game[];

export default function QuizGamesPreview() {
  const { key, search } = usePreviewLocation();
  const params = new URLSearchParams(search);
  const playing = games.find(game => game.id === params.get("preview"));
  const previous = useRef(playing);
  useEffect(() => {
    if (previous.current === playing) return;
    const from = previous.current;
    previous.current = playing;
    const target = playing ? ".game-page h1" : 'a[href="' + from?.url + '"]';
    document.querySelector<HTMLElement>("#main-content " + target)?.focus();
  }, [playing]);

  if (!playing) return <HubPage heading={parent.title} groups={[{ id: "quiz-games", items: games }]} />;
  if (playing === previews.mentioned) return <MostMentioned key={key} />;
  if (playing === previews.scriptle) return <Scriptle key={key} />;
  if (playing === previews.trivia) return <GamePage key={key} parent={parent} title={playing.name}
    related={[preview, previews.scriptle, previews.mentioned].map(g => ({ title: g.name, to: g.url, playable: true }))}
    help={<>
      <p>Templates use KJV wording. Turn on AI-generated questions to include draft questions that haven’t had human review. Each answer shows a Scripture reference. Daily uses your device’s date.</p>
      <p>Search names adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. SHK shortened labels for the pilot.</p>
    </>}
    instructions={<p>Select an answer and tap Check answer. For two answers, select both in either order. In Search, choose a result from the list. Each correct submission earns one point.</p>}>
    <TriviaGame />
  </GamePage>;
  return <GamePage key={key} parent={parent} title={preview.name}
    related={[previews.trivia, previews.scriptle, previews.mentioned].map(g => ({ title: g.name, to: g.url, playable: true }))}
    help={<p>In Build the Line and Unscramble, only the books in your round count. Two books can go side by side even if other books come between them in the Bible. Try again after a miss. Leaving or refreshing ends the round.</p>}
    instructions={<>
      <p><strong>Build the Line</strong> starts with two books in order. Tap a plus sign to put the new book before, between or after them.</p>
      <p><strong>Unscramble</strong> starts with shuffled books. Pick the earliest book left until you’ve put them all in Bible order. Tap the red minus to return a numbered book to the choices. Select Hide selected books before starting to show only the remaining choices.</p>
      <p>{Object.entries(prompts).map(([name, hint]) => <span key={name} className="order-tip"><strong>{name}</strong> {hint}</span>)}</p>
      <p>Each first-try answer earns one point. A timer runs even while Help is open. The two starting books in Build the Line are free.</p>
    </>}>
    <Quiz />
  </GamePage>;
}

function Quiz() {
  const [mode, setMode] = useState<Game>("Build the Line");
  const [hideSelected, setHideSelected] = useState(false);
  const [size, setSize] = useState(6);
  const [scope, setScope] = useState("Whole Bible");
  const [seconds, setSeconds] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [left, setLeft] = useState(0);
  const [variants, setVariants] = useState<Partial<Record<Game,boolean>>>({});
  const [round, setRound] = useState<Round>();
  const [quiz, setQuiz] = useState<ReturnType<typeof startChallenge>>();
  const heading = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);
  const build = mode === "Build the Line";
  const ordering = build || mode === "Unscramble";
  const source = scopes[scope] ?? allBooks;
  const sizes = ordering ? [...new Set([6,12,24,source.length].filter(n => n <= source.length))] : [6,12,24];
  const count = sizes.includes(size) ? size : sizes[0]!;
  const variant = variants[mode] ?? false;
  const active = !!(round || quiz);
  const complete = round ? !round.pool.length : quiz?.index === count;
  const expired = !!deadline && left === 0 && !complete;
  const done = complete || expired;
  const sound = useTimerSound("warnings", seconds, done ? 0 : deadline, expired);
  const question = quiz?.deck[quiz.index];
  const end = () => { setRound(undefined); setQuiz(undefined); setDeadline(0); };
  const start = () => {
    if (seconds) sound.unlock?.();
    started.current = true;
    setDeadline(seconds ? Date.now() + seconds * 1000 : 0);
    setLeft(seconds);
    if (mode === "Build the Line" || mode === "Unscramble") setRound(startRound(mode, count, source));
    else setQuiz(startChallenge(mode, source, count, variant));
  };
  useEffect(() => {
    if (!deadline || done) return;
    const timer = window.setInterval(() => setLeft(Math.max(0, Math.ceil((deadline-Date.now())/1000))), 200);
    return () => window.clearInterval(timer);
  }, [deadline, done]);
  useEffect(() => {
    if (started.current) heading.current?.focus();
  }, [active,done]);

  return <section className="order-game" onClickCapture={event => {
    if (active && !done && deadline && Date.now() >= deadline) {
      event.stopPropagation();
      setLeft(0);
    }
  }}>
    {!active ? <>
      <h2 ref={heading} tabIndex={-1}>Choose a mode</h2>
      <div className="order-modes">
        {modes.map(name => <button key={name} aria-pressed={mode === name} onClick={() => {
          setMode(name);
          if (name === "Testament Sprint" || (name === "Book Groups" && source.length < 27)) setScope("Whole Bible");
        }}>{name}</button>)}
      </div>
      <p aria-live="polite">{descriptions[mode]}</p>
      <fieldset><legend>{ordering ? "Books" : "Questions"} per round</legend>
        {sizes.map(n => <button key={n} aria-pressed={count === n} onClick={() => setSize(n)}>{n}</button>)}
      </fieldset>
      {mode === "Unscramble" && <label className="order-hide">
        <input type="checkbox" checked={hideSelected} onChange={event => setHideSelected(event.target.checked)} />
        Hide selected books
      </label>}
      {mode === "Mind the Gap" && <fieldset><legend>Find the gap</legend>
        {["Missing book","Count books"].map((text,i) => <button key={text} aria-pressed={variant === !!i}
          onClick={() => setVariants({...variants,[mode]:!!i})}>{text}</button>)}
      </fieldset>}
      {(mode === "Which Comes First?" || mode === "Spot the Swap") && <label className="order-hide">
        <input type="checkbox" checked={variant} onChange={e => setVariants({...variants,[mode]:e.target.checked})} />
        {mode === "Spot the Swap" ? "Adjacent swaps only" : "Nearby books only"}
      </label>}
      <div className="order-settings">
        {mode !== "Testament Sprint" && <label>Practice set
          <select value={scope} onChange={e => setScope(e.target.value)}>
            {Object.keys(scopes).filter(k => mode !== "Book Groups" || scopes[k]!.length >= 27)
              .map(name => <option key={name}>{name}</option>)}
          </select>
        </label>}
        <label>Timer<select value={seconds} onChange={e => setSeconds(Number(e.target.value))}>
          {[0,30,60,120].map(n => <option key={n} value={n}>{n ? n+" sec" : "Off"}</option>)}
        </select></label>
      </div>
      {seconds > 0 && sound.button()}
      <button className="order-main" onClick={start}>Start round</button>
    </> : done ? <>
      <h2 ref={heading} tabIndex={-1}>{expired ? "Time’s up!" : round ? "All "+count+" books in order!" : "Round complete!"}</h2>
      <p>{round?.firstTry ?? quiz?.score} of {count - (build ? 2 : 0)} correct on the first try</p>
      {expired && <p>{round?.line.length ?? quiz?.index} of {count} completed</p>}
      <button className="order-main" onClick={start}>Play again</button>
      <button onClick={end}>Change settings</button>
      {round && <ol className="order-review">{round.line.map(id => <li key={id}>{books[id]}</li>)}</ol>}
    </> : <>
      <div className="order-bar">
        <strong>{mode}</strong>
        {!!deadline && <><time>{left}s</time>{sound.button(true)}</>}
        <button onClick={end}>End round</button>
      </div>
      {quiz && question && <>
        <progress aria-label="Answered" value={quiz.index} max={count} />
        <div aria-live="polite" aria-atomic="true">
          <small>Question {quiz.index+1} of {count} · {quiz.score} points</small>
          <h2 tabIndex={-1} ref={heading}>{question.prompt}</h2>
          <p key={quiz.misses}>{quiz.pick !== null ? "Now pick the other book." : quiz.retry ? "Try again." :
            mode === "Mind the Gap" && !variant ? "Choose the missing book." :
            mode === "Testament Sprint" ? "Which testament?" : mode === "Spot the Swap" ? "Select two books." : "Choose one answer."}</p>
        </div>
        <div className={mode === "Spot the Swap" ? "order-swap" : "order-answers"}>
          {question.choices.map((choice,i) => <button key={i}
            aria-pressed={mode === "Spot the Swap" ? quiz.pick === i : undefined}
            onClick={() => setQuiz(answer(quiz,i))}>{choice}</button>)}
        </div>
      </>}
      {round && <>
      <progress aria-label="Books in order" value={round.line.length} max={count} />
      <div aria-live="polite" aria-atomic="true">
        <small>{round.line.length} of {count} in order</small>
        <h2 tabIndex={-1} ref={heading}>{build ? "Place " + books[round.pool[0]!] :
          round.line.length && round.line.at(-1)! > Math.min(...round.pool) ? "Which remaining book comes first?" :
          round.line.length ? "What comes after " + books[round.line.at(-1)!] + "?" : "Which book comes first?"}</h2>
        <p key={round.misses}>{round.retry ? "Try again · " + round.misses + (round.misses === 1 ? " miss" : " misses") :
          build ? "Tap + where this book belongs." : "Pick the earliest remaining book."}</p>
      </div>
      <div className={build ? "order-line" : "order-bank"}>
        {build ? [...round.line, null].map((id, i) =>
          <div key={i}>
            <button aria-label={i === 0 ? "Before " + books[round.line[0]!] : id === null ?
              "After " + books[round.line[i-1]!] : "Between " + books[round.line[i-1]!] + " and " + books[id]}
              onClick={() => setRound(choose(round, i))}>+</button>
            {id !== null && <span>{books[id]}</span>}
          </div>) :
          <>
          {!hideSelected && round.line.map((id, i) => <div className="order-placed" key={id}>
            <span>{books[id]}</span>
            <b>{i + 1}</b>
            <button aria-label={"Remove " + books[id]} onClick={event => {
              const bank = event.currentTarget.closest(".order-bank");
              setRound(unplace(round, id));
              requestAnimationFrame(() => bank?.querySelector<HTMLButtonElement>(".order-choice")?.focus());
            }}><span aria-hidden="true">−</span></button>
          </div>)}
          {round.pool.map((id, i) => <button className="order-choice" key={i} onClick={event => {
            const previous = event.currentTarget.previousElementSibling;
            const next = choose(round, i);
            if (i === next.pool.length && previous instanceof HTMLElement) previous.focus();
            setRound(next);
          }}><span>{books[id]}</span><span aria-hidden="true" className="order-add" /></button>)}
          </>}
      </div>
      </>}
    </>}
  </section>;
}