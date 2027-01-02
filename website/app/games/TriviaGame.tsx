import { useGameSession } from "./useGameSession";
import { useRef, useState } from "react";
import { shuffle } from "./bookOrder";
import { relatedCards } from "./GameArt";
import { GamePage } from "./GamePage";
import { useGameFeedback } from "./useGameFeedback";
import { previews } from "./previews";
import { aiQuestions } from "./triviaAI";
import { humanQuestions } from "./triviaHuman";
import { templateQuestions } from "./triviaTemplates";
import { correct, dailySet, findChoices, localDay, select, playable, type Question, type Mode } from "./triviaRound";
import { SeeScripture } from "../shared/SeeScripture";
import { feedbackFormUrl } from "../shared/navigation";
import "./trivia.css";

const formats = ["All formats", "Multiple choice", "True or false", "Select multiple", "Search"];
const pool = playable(humanQuestions, templateQuestions, aiQuestions);
const available = formats.filter(f => f === formats[0] || pool.some(q => q.format === f));

function deal(items: Question[], last?: string) {
  const next = shuffle(items);
  if (next.length>1 && next[0]?.id===last) next.reverse();
  return next;
}
function prepare(item: Question): Question {
  if (item.format==="Search" || item.format==="True or false") return item;
  return {...item,choices:shuffle(item.choices)};
}

function AnswerReview({ item, selected }: { item: Question; selected: string[] }) {
  const mistakes = item.choices.filter(c => selected.includes(c.id) && !item.answers.includes(c.id));
  const answers = item.choices.filter(c => item.answers.includes(c.id));
  const multiple = answers.length > 1;
  const partial = mistakes.length > 0 && mistakes.length < answers.length;

  return <div className="trivia-reveal">
    {mistakes.length > 0 && <div className="trivia-answer trivia-answer--wrong">
      <span aria-hidden="true">×</span>
      <div>
        <small>{!multiple ? "Your answer" : mistakes.length === 1 ? "Incorrect choice" : "Incorrect choices"}</small>
        {mistakes.map(c => <strong key={c.id}>{c.label}</strong>)}
      </div>
    </div>}
    <div className="trivia-answer trivia-answer--right">
      <span aria-hidden="true">✓</span>
      <div>
        <small>{multiple ? "Correct answers" : "Correct answer"}</small>
        {answers.map(c => <strong key={c.id}>{c.label}
          {partial && <span>{selected.includes(c.id) ? "Chosen" : "Missed"}</span>}
        </strong>)}
      </div>
    </div>
    <p>{item.explanation}</p>
    <SeeScripture source={item.source} edition={item.edition} />
  </div>;
}

export function TriviaGame({ dailyEntry = false }: { dailyEntry?: boolean }) {
  const parent = dailyEntry ? { title: "Daily Games", to: "/games/daily" } :
    { title: "Quiz Games", to: "/games/quiz" };
  return <GamePage parent={parent} title={previews.trivia.name}
    related={relatedCards(dailyEntry ? "dailyTrivia" : "trivia")}
    help={<>
      <p className="game-page__help-note">
        <strong>A note about AI</strong>
        Trivia is the one game where I’ve made an exception to my usual review process. I haven’t personally checked
        every AI-written question, answer, or explanation. Please{" "}
        <a href={feedbackFormUrl} target="_blank" rel="noopener noreferrer">report any mistakes</a>.
      </p>
      <p>After checking your answer, tap See Scripture to read the KJV passage or its entire chapter without leaving the round. Daily uses your device’s date.</p>
      <p>Search names adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. SHK shortened labels for the pilot.</p>
    </>}
    instructions={<p>Select an answer and tap Check answer. For two answers, select both in either order. In Search, choose a result from the list. Each correct submission earns one point.</p>}>
    <TriviaRound />
  </GamePage>;
}

function TriviaRound() {
  const { feedback, tool } = useGameFeedback();
  const [mode,setMode] = useState<Mode>("Daily");
  const [format,setFormat] = useState(formats[0]!);
  const [stage,setStage] = useState<"setup"|"answer"|"feedback"|"summary">("setup");
  const [deck,setDeck] = useState<Question[]>([]);
  const [score,setScore] = useState(0);
  const [answered,setAnswered] = useState(0);
  const [selected,setSelected] = useState<string[]>([]);
  const [query,setQuery] = useState("");
  const panel = useRef<HTMLElement>(null);
  const checkButton = useRef<HTMLButtonElement>(null);
  const daily = mode==="Daily";
  const item = deck[0];
  const locked = stage==="feedback";
  const isCorrect = item && correct(item,selected);
  function unlimited(last?: string) {
    return deal(format===formats[0] ? pool : pool.filter(q => q.format===format), last);
  }

  function go(next: typeof stage) {
    setStage(next);
    requestAnimationFrame(() => {
      const game = panel.current;
      if (!game) return;
      game.querySelector("h2")?.focus({ preventScroll: true });
      const play = game.closest(".game-page[data-expanded] .game-page__play");
      if (play) {
        play.scrollTop = 0;
        return;
      }
      // The page's scroll padding reserves room for the mobile navigation.
      game.scrollIntoView({ block: game.getBoundingClientRect().top < 0 ? "start" : "nearest" });
    });
  }
  useGameSession(stage !== "setup", () => go("setup"),
    stage === "summary" || (daily && locked && deck.length === 1) ? "idle" : undefined);
  function show(items: Question[]) {
    // Only shuffle the choices for the question about to be displayed.
    items[0] = prepare(items[0]!);
    setDeck(items);
    setSelected([]);
    setQuery("");
    go("answer");
  }
  function start() {
    setScore(0);
    setAnswered(0);
    show(daily ? dailySet(pool,localDay(new Date())) : unlimited());
  }
  function choose(id: string, count: number) {
    const choices = select(selected, id, count);
    setSelected(choices);
    if (choices.length === count) {
      checkButton.current?.scrollIntoView({ block: "nearest" });
    }
  }
  function submit() {
    if (!item || locked || selected.length!==item.answers.length) return;
    feedback(!!isCorrect, daily && deck.length === 1);
    if (isCorrect) setScore(score+1);
    setAnswered(answered+1);
    go("feedback");
  }
  function next() {
    if (deck.length>1) show(deck.slice(1));
    else if (daily) go("summary");
    else show(unlimited(item?.id));
  }

  return <section className="trivia" ref={panel}>
    {tool}
    {stage==="setup" ? <>
      <h2 tabIndex={-1}>Choose a round</h2>
      <div className="trivia-row">
        {(["Daily","Unlimited"] as const).map(m=>
          <button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{m}</button>)}
      </div>
      <p>{daily ? "Five questions for today. Replay the same set anytime." :
        "Keep playing until you end the round."}</p>
      {!daily && available.length>2 && <label>Answer format
        <select value={format} onChange={e=>setFormat(e.target.value)}>
          {available.map(f=><option key={f}>{f}</option>)}
        </select>
      </label>}
      <button className="trivia-main" onClick={start}>Start round</button>
    </> : stage==="summary" ? <>
      <h2 tabIndex={-1}>{daily ? "Daily" : "Unlimited"} results</h2>
      <strong className="trivia-result">{score} / {answered}</strong>
      <p>{answered ? Math.round(100*score/answered)+"% correct" : "No answers submitted."}</p>
      <button className="trivia-main" onClick={start}>Play again</button>
      <button onClick={()=>go("setup")}>Change settings</button>
    </> : item && <>
      <div className="trivia-question">
        <div className="trivia-meta">
          <span>{mode} · {answered+Number(!locked)}{daily && " of 5"}</span>
          <span>{score} correct</span>
        </div>
        {daily && <progress aria-label="Answers submitted" value={answered} max={5}/>}
        <h2 tabIndex={-1} data-result={locked ? (isCorrect ? "right" : "wrong") : undefined}>
          {locked ? (isCorrect ? "Correct!" : "Incorrect") : item.format}
        </h2>
        <div className="trivia-prompt">{item.prompt}</div>
      </div>
      <div className="trivia-responses">
        {locked ? <>
          <AnswerReview item={item} selected={selected} />
          <button className="trivia-main" onClick={next}>{daily && deck.length===1 ? "See results" : "Next"}</button>
        </> : <>
          <p>{item.format==="Search" ? "Search and select one person." : item.format==="True or false" ?
            "Choose true or false." : item.answers.length===1 ? "Select one answer." : "Select "+item.answers.length+" answers."}</p>
          {item.format==="Search" && <input type="search" aria-label="Search people" placeholder="Search people"
            autoComplete="off" value={query} onChange={e=>{setSelected([]);setQuery(e.target.value);}}/>}
          <div className={item.format==="Search" ? "trivia-list" :
            item.format==="True or false" ? "trivia-row" : "trivia-options"}>
            {item.format==="Search" && !findChoices(item.choices,query).length && <p>No matches</p>}
            {(item.format==="Search" ? findChoices(item.choices,query) : item.choices).map(c=>
              <button key={c.id} aria-pressed={selected.includes(c.id)}
                disabled={item.answers.length>1 && selected.length===item.answers.length && !selected.includes(c.id)}
                onClick={()=>choose(c.id,item.answers.length)}>{c.label}</button>)}
          </div>
          <button ref={checkButton} className="trivia-main" disabled={selected.length!==item.answers.length} onClick={submit}>Check answer</button>
        </>}
        {(!daily || !locked || deck.length>1) && <button onClick={()=>go(answered ? "summary" : "setup")}>End round</button>}
      </div>
    </>}
  </section>;
}
