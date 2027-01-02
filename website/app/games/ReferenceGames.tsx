import { useGameSession } from "./useGameSession";
import { Suspense, useLayoutEffect, useRef, useState } from "react";
import { SeeScripture } from "../shared/SeeScripture";
import { lazyGame } from "./lazyGame";
import { GamePage } from "./GamePage";
import { useGameFeedback } from "./useGameFeedback";
import { relatedCards } from "./GameArt";
import { previews } from "./previews";
import { canon, distributionQuestions, patternQuestions, peakBooks, placement, profiles, timelineQuestions, typedName, type Limit, type Profile, type TimelineMode } from "./referenceRound";
import "./reference-games.css";

const ReferenceChapters = lazyGame(() => import("./ReferenceChapters").then(m => m.ReferenceChapters));

const testaments = [
  { name: "Old Testament", books: canon.filter(b => b.testament === "old") },
  { name: "New Testament", books: canon.filter(b => b.testament === "new") },
];

function Pattern({ profile, selected, choose, compact }: {
  profile: Profile; selected?: number; choose?: (index: number) => void; compact?: boolean;
}) {
  const peak = Math.max(...profile.books.map(b => b.count));
  const summary = profile.books.map(b => b.title + " " + b.count).join(", ");
  return <span className="ref-chart" role={choose ? "group" : "img"} aria-label={choose ? "Book counts" : summary}>
    {testaments.map(({ name, books }, i) => <span key={name}>
      {compact ? <small>{i ? "NT" : "OT"}</small> :
        <span className="ref-axis"><span>{books[0]!.name}</span><strong>{name}</strong><span>{books.at(-1)!.name}</span></span>}
      <span className="ref-bars">
        {books.map(book => {
          const index = profile.books.findIndex(b => b.title === book.name);
          const hit = profile.books[index];
          if (!hit) return <span key={book.id} aria-hidden="true" />;
          const label = book.name + " · " + hit.count;
          const bar = <i style={{ height: (100 * hit.count / peak) + "%" }} />;
          // The adjacent book list provides the same controls by keyboard
          // without requiring a stop for every bar in a dense pattern.
          return choose ? <button key={book.id} title={label} aria-label={label} tabIndex={-1}
            data-current={index === selected || undefined} onClick={() => choose(index)}>{bar}</button> :
            <span key={book.id} title={label}>{bar}</span>;
        })}
      </span>
    </span>)}
  </span>;
}

function Explorer({ profile, reveal, index, choose }: {
  profile: Profile; reveal: boolean; index: number; choose: (index: number) => void;
}) {
  const book = profile.books[index]!;
  const [expanded, setExpanded] = useState(false);
  return <>
    <div className="ref-browser">
      <select aria-label="Mentions by book" value={index} onChange={e => choose(Number(e.target.value))}>
        {profile.books.map((b, i) => <option key={b.index} value={i}>{b.title} · {b.count} {b.count === 1 ? "mention" : "mentions"}</option>)}
      </select>
      {reveal && !expanded && <SeeScripture source={book.source} variant="compact" />}
      <button className="ref-minor" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? "Hide chapters" : "Chapters"}
      </button>
    </div>
    {expanded && <Suspense fallback={<p role="status">Loading chapters…</p>}>
      <ReferenceChapters key={book.index} profile={profile} book={book} reveal={reveal} />
    </Suspense>}
  </>;
}

function QuestionHeading({ children }: { children: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { heading.current?.focus(); }, []);
  return <h2 ref={heading} tabIndex={-1}>{children}</h2>;
}

type QuestionProps = { profile: Profile; award: (points: number) => void; next: () => void };

function NameEntry({ name, limit, submit, showChoices }: {
  name: string; limit: Limit; submit: (value: string) => void; showChoices: () => void;
}) {
  const [value, setValue] = useState("");
  const [hint, setHint] = useState(false);
  const [invalid, setInvalid] = useState(false);
  return <form className="ref-entry" onSubmit={event => {
    event.preventDefault();
    const match = typedName(value, limit);
    if (match) submit(match);
    else setInvalid(true);
  }}>
    <div>
      <input aria-label="Your guess" value={value} placeholder="Type a name" autoComplete="off"
        spellCheck={false} autoCorrect="off" maxLength={48} aria-invalid={invalid}
        onChange={event => { setValue(event.target.value); setInvalid(false); }} />
      <button type="submit" className="ref-main" disabled={!value.trim()}>Guess</button>
    </div>
    {invalid && <p role="alert">That name isn’t in this round’s pool. Check the spelling or show choices.</p>}
    <div>
      {hint ? <span role="status">Starts with {name[0]} · {name.length} letters</span> :
        <button type="button" className="ref-minor" onClick={() => setHint(true)}>Letter hint</button>}
      <button type="button" className="ref-minor" onClick={showChoices}>Show choices</button>
    </div>
  </form>;
}

function Distribution({ profile, choices, award, next, typeName, limit }: QuestionProps & {
  choices: string[]; typeName: boolean; limit: Limit;
}) {
  const [showChoices, setShowChoices] = useState(!typeName);
  function submit(name: string) {
    setGuess(name);
    award(Number(name === profile.name));
  }
  const [guess, setGuess] = useState("");
  const [selected, choose] = useState<number>();
  const showCounts = !!guess || selected !== undefined;
  const correct = guess === profile.name;
  return <>
    <QuestionHeading>{guess ? (correct ? "Correct! " : "It was ") + profile.name : "Which name fits this pattern?"}</QuestionHeading>
    <p>{showCounts ? profile.total.toLocaleString("en-US") + " mentions across " + profile.books.length + " books" :
      "Tap a colored bar to see its book."}</p>
    <Pattern profile={profile} selected={showCounts ? selected ?? 0 : undefined} choose={choose} />
    {showCounts ? <Explorer profile={profile} index={selected ?? 0} choose={choose} reveal={!!guess} /> :
      <button className="ref-minor" onClick={() => choose(0)}>Show book counts</button>}
    {showChoices ? <div className="ref-choices">
      {choices.map(name => <button key={name} disabled={!!guess}
        data-result={guess ? name === profile.name ? "right" : name === guess ? "wrong" : undefined : undefined}
        onClick={() => submit(name)}>
        {guess && name === profile.name ? "✓ " : name === guess ? "× " : ""}{name}
      </button>)}
    </div> : guess ? <p>You guessed {guess}.</p> :
      <NameEntry name={profile.name} limit={limit} submit={submit} showChoices={() => setShowChoices(true)} />}
    {guess && <Advance message={correct ? "Correct! " + profile.name : "The answer was " + profile.name}
      next={next} />}
  </>;
}

function MatchPattern({ profile, patterns, award, next }: QuestionProps & { patterns: Profile[] }) {
  const [pick, setPick] = useState<Profile>();
  const [hint, setHint] = useState(false);
  const [book, setBook] = useState(0);
  const letter = (p: Profile) => "ABC"[patterns.indexOf(p)]!;
  const result = pick === profile ? "Correct! " : "It was ";
  return <>
    <QuestionHeading>{pick ? result + "chart " + letter(profile) : "Which chart belongs to " + profile.name + "?"}</QuestionHeading>
    <div className="ref-patterns">
      {patterns.map(option => {
        const highest = peakBooks(option);
        const label = letter(option);
        return <button key={label} disabled={!!pick}
          data-mark={!pick ? undefined : option === profile ? "right" : option === pick ? "wrong" : undefined}
          onClick={() => { setPick(option); award(Number(option === profile)); }}>
          <strong>{label}</strong>
          <Pattern profile={option} compact />
          {(pick || hint) && <span className="ref-reveal">{pick ?
            (option === profile ? "✓ " : option === pick ? "× " : "") + option.name :
            highest.map(b => b.title).join(" · ")}</span>}
        </button>;
      })}
    </div>
    {pick ? <>
      <p>{profile.name} · {profile.total.toLocaleString("en-US")} mentions across {profile.books.length} books</p>
      <Explorer profile={profile} index={book} choose={setBook} reveal />
      <Advance message={result + "chart " + letter(profile)} next={next} />
    </> : !hint && <button className="ref-minor" onClick={() => setHint(true)}>Show top books</button>}
  </>;
}

function Advance({ message, next }: { message: string; next: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => { button.current?.focus(); }, []);
  return <button ref={button} className="ref-main" aria-label={message + ". Continue"} onClick={next}>Continue →</button>;
}

function Timeline({ profile, mode, award, next }: QuestionProps & { mode: TimelineMode }) {
  const peak = mode === "Most mentions";
  const [book, setBook] = useState(Math.floor(canon.length / 2));
  const [submitted, setSubmitted] = useState(false);
  const selected = canon[book]!;
  const { target, answers, distance, points, direction } = placement(book, profile, mode);
  const feedback = distance ? target.title + " is " + distance + (distance === 1 ? " book " : " books ") + direction + "." : "Exactly right!";
  return <>
    <p className="ref-kicker">{mode} · KJV</p>
    <QuestionHeading>{"Where is " + profile.name + (peak ? " mentioned most?" : " first named?")}</QuestionHeading>
    {submitted ? <>
      <p>You chose {selected.name}. {feedback}</p>
      <div className="ref-finding">
        <strong>{target.title}</strong>
        <span>+{points} {points === 1 ? "point" : "points"}</span>
      </div>
      {peak ? <>
        <p>{target.count} {target.count === 1 ? "mention" : "mentions"}{answers.length > 1 && " each · All tied books count"}</p>
        <div className="ref-peaks">{answers.map(b =>
          <SeeScripture key={b.id} source={b.source} variant="compact">Read {b.source}</SeeScripture>)}</div>
      </> : <SeeScripture source={target.source} variant="compact">Read {target.source}</SeeScripture>}
      <Pattern profile={profile} />
      <p>{profile.name} appears in {profile.books.length} {profile.books.length === 1 ? "book" : "books"}.</p>
      <Advance message={feedback + (peak ? " Most mentions in " + answers.map(b => b.title).join(", ") : " First named in " + target.source)} next={next} />
    </> : <>
      <p>Move along the Bible or pick a book by name.</p>
      <div className="ref-track">
        <div className="ref-axis"><span>Genesis</span><strong>Book {book + 1} of {canon.length}</strong><span>Revelation</span></div>
        <input type="range" min={0} max={canon.length - 1} value={book}
          aria-label="Bible book order" aria-valuetext={selected.name} onChange={e => setBook(e.target.valueAsNumber)} />
        <div className="ref-divisions">
          {testaments.map(t => <span key={t.name} style={{ flex: t.books.length }}>{t.name}</span>)}
        </div>
      </div>
      <div className="ref-picker">
        <button aria-label="Previous book" disabled={!book} onClick={() => setBook(book - 1)}>‹</button>
        <select aria-label="Choose book" value={book} onChange={e => setBook(Number(e.target.value))}>
          {testaments.map(t => <optgroup key={t.name} label={t.name}>
            {t.books.map(b => <option key={b.id} value={canon.indexOf(b)}>{b.name}</option>)}
          </optgroup>)}
        </select>
        <button aria-label="Next book" disabled={book === canon.length - 1} onClick={() => setBook(book + 1)}>›</button>
      </div>
      <button className="ref-main" onClick={() => { award(points); setSubmitted(true); }}>Check {selected.name}</button>
    </>}
  </>;
}

type Game = "distribution" | "timeline";
type Question = { answer: Profile; choices?: string[]; patterns?: Profile[] };

export function ReferenceGames({ game }: { game: Game }) {
  const { feedback, tool } = useGameFeedback();
  const timeline = game === "timeline";
  const [limit, setLimit] = useState<Limit>(25);
  const [answerMode, setAnswerMode] = useState("Multiple choice");
  const [mode, setMode] = useState<TimelineMode>("First appearance");
  const peak = mode === "Most mentions";
  const reverse = answerMode === "Pick the chart";
  const [length, setLength] = useState(5);
  const [round, setRound] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const current = round[index];
  const back = useGameSession(round.length > 0, () => setRound([]), current ? "live" : "idle");
  function start() {
    setRound(timeline ? timelineQuestions(limit, length, mode) :
      reverse ? patternQuestions(limit, length) : distributionQuestions(limit, length));
    setIndex(0);
    setScore(0);
  }
  const actions = {
    award(points: number) {
      feedback(points === (timeline ? 3 : 1), index === round.length - 1);
      setScore(score + points);
    },
    next: () => setIndex(index + 1),
  };

  return <GamePage title={previews[game].name} parent={{ title: "Quiz Games", to: "/games/quiz" }}
    related={relatedCards(game)}
    help={<>
      <p>These are KJV personal names from Most Mentioned. We count each written mention. People with the same name share a total. Abram and Abraham count separately. Israel counts for Jacob but excludes the nation.</p>
      <p>Ties are included. Top 100 reaches 103 names. Counts are still under review.</p>
      <p>{timeline ? "First means the earliest written mention in Bible book order. This can be a genealogy, or a different person with the same name." : "Patterns use names found in at least three books."}</p>
      <p>KJV via CrossWire Bible Society and eBible.org. SHK adapted <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> to identify and count personal names.</p>
    </>}
    instructions={timeline ? <>
      <p>Find the first book to use the name or the book that mentions it most. If books tie for the most mentions, any of them earns full points. Near misses use the closest tied book. Slide from Genesis to Revelation, use the arrows to move one book, or choose from the list. Check your answer to see the passage.</p>
      <p>Earn 3 points for the exact book, 2 for one book away and 1 for two or three away. The chart shows where else the name appears. Refreshing ends the round.</p>
    </> : <>
      <p>Read each row from left to right in Bible order. Each column is one book. Taller bars mean more mentions. Both rows use the same scale. Even one mention gets a visible mark.</p>
      <p>Choose one of four names, type a name or match a name to one of three charts. Each chart scales to its own tallest bar. Show top books reveals where each chart peaks. In a typed round you can ask for the first letter and length or show choices for just that question. Each correct answer earns a point. Only names in the selected pool count as guesses.</p>
      <p>Tap a colored bar or choose Show book counts, then Chapters to see which chapters contain the name. After answering you can read the first matching verse in any of those chapters. Refreshing ends the round.</p>
    </>}>
    <section className="ref-play">
      {tool}
      {!round.length ? <div className="ref-inner">
        {timeline ? <>
          <p className="ref-kicker">{mode} · KJV</p>
          <h2>{peak ? "Which book mentions the name most?" : "Where does the name first appear?"}</h2>
          <p>Place a name in Bible book order. The closer you get, the more points you earn.</p>
          <p>{peak ? "Any book tied for the most mentions earns full points." : "For example, David first appears in Ruth 4:17."}</p>
          <fieldset className="ref-answer-mode"><legend>Find the book</legend>
            {(["First appearance", "Most mentions"] as const).map(m =>
              <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m}</button>)}
          </fieldset>
        </> : <>
          <p className="ref-kicker">Name distribution · KJV</p>
          <h2>{reverse ? "Can you spot the chart?" : "Can you spot the name?"}</h2>
          <p>{reverse ? "Match a name to one of three charts in Bible book order." : "Find the name from the books where it appears."}</p>
          <div className="ref-example">
            <Pattern profile={profiles[0]!} />
            <p>Example · {profiles[0]!.name}</p>
          </div>
          <fieldset className="ref-answer-mode"><legend>How to answer</legend>
            {["Multiple choice", "Type the name", "Pick the chart"].map(m =>
              <button key={m} aria-pressed={answerMode === m} onClick={() => setAnswerMode(m)}>{m}</button>)}
          </fieldset>
        </>}
        <fieldset><legend>Most mentioned names</legend>
          {([25, 50, 100] as const).map(n => <button key={n} aria-pressed={n === limit} onClick={() => setLimit(n)}>Top {n}</button>)}
        </fieldset>
        <fieldset><legend>Questions</legend>
          {[5, 10, 20].map(n => <button key={n} aria-pressed={n === length} onClick={() => setLength(n)}>{n}</button>)}
        </fieldset>
        <button className="ref-main" onClick={start}>Start round</button>
      </div> : current ? <div className="ref-inner" key={index}>
        <div className="ref-meta"><span>Question {index + 1} of {length}</span><span>Score {score}</span></div>
        {current.patterns ? <MatchPattern profile={current.answer} patterns={current.patterns} {...actions} /> :
          current.choices ? <Distribution profile={current.answer} choices={current.choices} typeName={answerMode === "Type the name"} limit={limit} {...actions} /> :
          <Timeline profile={current.answer} mode={mode} {...actions} />}
        <button className="ref-minor" onClick={back}>Change settings</button>
      </div> : <div className="ref-inner">
        <p className="ref-kicker">Round complete</p>
        <QuestionHeading>{score + " out of " + (timeline ? 3 * length : length)}</QuestionHeading>
        <button className="ref-main" onClick={start}>Play again</button>
        <button className="ref-minor" onClick={() => setRound([])}>Change settings</button>
      </div>}
    </section>
  </GamePage>;
}
