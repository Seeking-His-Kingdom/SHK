import { useGameSession } from "./useGameSession";
import { reviewGames } from "./reviewGames.ts";
import staged from "../../staging-assets/games/scriptle.v1.json" with { type: "json" };
import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { SeeScripture } from "../shared/SeeScripture";
import { useDailyDate } from "../shared/scripture/useDailyDate";
import { GamePage } from "./GamePage";
import { useGameFeedback } from "./useGameFeedback";
import { sections } from "./bookOrder";
import { relatedCards } from "./GameArt";
import { findChoices, type Mode } from "./triviaRound";
import { readScriptle, restoreScriptle, saveScriptle, scriptleDay, subscribeScriptle, temporaryScriptle } from "./scriptleDaily";
import {
  compare, compareNames, dailyRound, eraGap, eraGroups, eras, frequencyBands, guessLimit, initial, makeRoster,
  outcome, randomRound, resolveName, submitGuess,
  type Person, type Round, type ScriptlePreview,
} from "./scriptleRound";
import "./scriptle.css";

async function localProfiles() {
  const files = import.meta.glob<ScriptlePreview>("../../local-preview/scriptle.v1.json", { import: "default" });
  return Object.values(files)[0]?.();
}

const local = import.meta.env?.DEV ? await localProfiles() : undefined;
const people = makeRoster(sections, local ?? (reviewGames ? staged as ScriptlePreview : undefined));
const alphabetical = [...people].sort(compareNames);
const modes: Mode[] = ["Unlimited", "Daily"];

export function Scriptle({ dailyEntry = false, embeddedDate }: { dailyEntry?: boolean; embeddedDate?: string }) {
  const today = useDailyDate(!embeddedDate);
  const date = embeddedDate ?? today;
  const parent = dailyEntry ? { title: "Daily Games", to: "/games/daily" } :
    { title: "Quiz Games", to: "/games/quiz" };
  return <GamePage parent={parent} title="Scriptle" embedded={!!embeddedDate}
    shortcut={embeddedDate && <time dateTime={embeddedDate}>{new Date(embeddedDate).toLocaleDateString("en-US", {
      timeZone: "UTC", year: "numeric", month: "short", day: "numeric",
    })}</time>}
    help={<>
      <p>Each tile describes your guess. Green means a match. Arrows point toward the answer.</p>
      <p><strong>Name</strong> shows the first letter of the displayed name. Yellow means the same initial. Red means a different one. Follow ↑ for a name earlier in the A–Z list or ↓ for a later one, even when the initials match.</p>
      <p><strong>Name length</strong> counts letters in the displayed name. Skip spaces and anything in parentheses. Follow ↑ for more letters or ↓ for fewer.</p>
      <p><strong>Gender</strong> is green for a match and red for a difference.</p>
      <p><strong>Section</strong> uses the book of the Scripture passage shown when the round ends. Yellow means the same testament but a different section. Red means the other testament.</p>
      <p><strong>Story era</strong> uses the first verse of that passage. Yellow means one era away. Follow ← for an earlier era or → for a later one. The order is {eras.join(" → ")}.</p>
      <p><strong>Frequency</strong> counts distinct verses that BibleData links to each person, including alternate names and titles. Each verse counts once. Arrows point to a higher or lower group. A green tile means the same group.</p>
      <ul className="scriptle-bands">
        {frequencyBands.map(band => <li key={band.min}><strong>{band.label}</strong> {band.range} verses</li>)}
      </ul>
      <p>If you guess Peter and the answer is Paul, the P is yellow. The arrow points up because Paul comes before Peter.</p>
      <p>See Instructions for the book groups and story era rules.</p>
      <p>People and verse counts adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. SHK selected the names and passages and defined the era rules.</p>
    </>}
    instructions={<>
      <p>Find the hidden person in six guesses. Pick a name or search for one, then tap Guess. Use the six clues to narrow your next choice. Arrows point toward the answer. Your newest guess appears first.</p>
      <p>Daily changes at midnight Central time. Open the calendar on Daily to play an earlier puzzle. This browser remembers your guesses for each date.</p>
      {!embeddedDate && <p>Unlimited gives you a new person each round. You can switch between the two rounds without losing your guesses on this page.</p>}
      <p>Each person has one Scripture passage. Its book gives you the section. Scriptle uses the first verse to assign the story era. For example, Noah and Joseph both appear in Genesis, but their passages fall in different eras.</p>
      <GroupGuide title="Book groups by section" groups={sections} />
      <GroupGuide title="Story eras in order" groups={eraGroups} />
    </>}
    related={embeddedDate ? [] : relatedCards(dailyEntry ? "dailyScriptle" : "scriptle")}>
    {date && <Board initialMode={dailyEntry || embeddedDate ? "Daily" : "Unlimited"} date={date} embedded={!!embeddedDate} />}
  </GamePage>;
}

function GroupGuide({ title, groups }: { title: string; groups: { name: string; books: string[] }[] }) {
  return <details className="scriptle-guide">
    <summary>{title}</summary>
    <dl>
      {groups.map(group => <div key={group.name}>
        <dt>{group.name}</dt>
        <dd>{group.books.join(", ")}</dd>
      </div>)}
    </dl>
  </details>;
}

function Board({ initialMode, date, embedded }: { initialMode: Mode; date: string; embedded: boolean }) {
  const { feedback, tool } = useGameFeedback();
  const [mode, setMode] = useState(initialMode);
  const [unlimited, setUnlimited] = useState(() => randomRound(people));
  const saved = useSyncExternalStore(subscribeScriptle, () => readScriptle(date), () => null);
  const latest = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const round = mode === "Daily" ? restoreScriptle(people, date, saved) : unlimited;
  const { answer, guesses } = round;
  const status = outcome(round);
  const left = guessLimit - guesses.length;
  const playing = status === "playing";
  const won = status === "won";

  // Daily progress belongs to the calendar. Returning home never erases it.
  const unsaved = !embedded && unlimited.guesses.length > 0 && outcome(unlimited) === "playing";
  useGameSession(!embedded && (mode !== initialMode || unlimited.guesses.length > 0), () => {
    setMode(initialMode);
    setUnlimited(randomRound(people));
  }, unsaved ? "live" : temporaryScriptle(date) ? "temporary" : "idle");

  function focusRound() {
    requestAnimationFrame(() => {
      const el = heading.current;
      el?.focus({ preventScroll: true });
      const board = el?.closest(".scriptle");
      // Keep the room above Search when the new clues are already in view.
      const newest = board?.querySelector(".scriptle-history li")?.getBoundingClientRect();
      const nav = document.querySelector(".mobile-bottom-nav")?.getBoundingClientRect();
      if (board && newest && !board.closest("[data-expanded]") &&
          board.getBoundingClientRect().top >= (document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0) &&
          newest.bottom <= (nav?.height ? nav.top : window.innerHeight)) return;
      board?.scrollIntoView({ block: "start" });
    });
  }

  function update(next: Round) {
    if (mode === "Daily") saveScriptle(date, next);
    else setUnlimited(next);
    focusRound();
  }

  return <section className="scriptle" aria-label="Scriptle">
    {tool}
    {!embedded && <div className="scriptle-modes" role="group" aria-label="Game mode">
      {modes.map(m => <button key={m} type="button" aria-pressed={mode === m}
        onClick={() => setMode(m)}>
        <ModeIcon daily={m === "Daily"} />{m}
      </button>)}
    </div>}
    <div className="scriptle-heading">
      <span aria-hidden="true" className="scriptle-seal">{playing ? "?" : won ? "✓" : "×"}</span>
      <div>
        <h2 ref={heading} tabIndex={-1} aria-describedby={guesses.length ? latest : undefined}>{playing ? "Who am I?" : won ? "You found me!" : "Out of guesses"}</h2>
        <div>{playing ? left+" "+(left === 1 ? "guess" : "guesses")+" left" :
          won ? "Solved in "+guesses.length+(guesses.length === 1 ? " guess" : " guesses") : "Answer revealed"}</div>
      </div>
    </div>
    {playing ? <>
      {!guesses.length && <p className="scriptle-intro">Compare name, length, gender, section, era and frequency. The first arrow points up or down the A–Z list.</p>}
      <Picker key={(mode === "Daily" ? date : mode) + guesses.length} guesses={guesses}
        onGuess={person => {
          const next = submitGuess(round, person);
          if (next === round) return;
          feedback(outcome(next) === "won", true);
          update(next);
        }} />
    </> : <>
      <div className="scriptle-solution" id={latest}>
        <h3>{answer.label}</h3>
        <div>{answer.section} · {answer.era}</div>
        <div>{answer.letters} letters · {answer.gender}</div>
        <div className="scriptle-count">{answer.frequency.label} · {answer.verses} verses</div>
        <div className="scriptle-readings">
          <SeeScripture source={answer.story} />
        </div>
      </div>
      <button type="button" className="scriptle-primary" onClick={() =>
        update(mode === "Daily" ? dailyRound(people, scriptleDay(date)) : randomRound(people, answer))}>
        {mode === "Daily" ? "Replay Daily" : "Play again"}
      </button>
    </>}
    {guesses.length > 0 && <ol className="scriptle-history" reversed aria-label="Guesses, newest first">
      {guesses.slice().reverse().map((p,i) =>
        <ClueRow key={p.id} id={playing && i === 0 ? latest : undefined}
          person={p} answer={answer} number={guesses.length-i} />)}
    </ol>}
  </section>;
}

function Picker({ guesses, onGuess }: { guesses: Person[]; onGuess: (person: Person) => void }) {
  const [query, setQuery] = useState("");
  const initial = guesses.length ? "closed" : "browse";
  const [view, setView] = useState<"closed" | "browse" | "filter">(initial);
  const grid = view === "browse" && !guesses.length && !query;
  const open = view !== "closed";
  const names = useId();
  const submit = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [pickedId, setPickedId] = useState<string>();
  const typed = query.trim().toLowerCase();
  const { selected, exact } = resolveName(alphabetical, query, pickedId);
  const ambiguous = view === "filter" && exact.length > 1;
  const choices = ambiguous ? exact : alphabetical;
  const available = choices.filter(p => !guesses.some(g => g.id === p.id));
  const matches = view === "filter" && !ambiguous ? findChoices(available, query.replace(/[^a-z0-9]+/gi, " ")) : available;
  const repeated = guesses.some(p => p.id === selected?.id);
  const showMatch = view === "filter" && selected && selected.label.toLowerCase() !== typed;
  const dropdown = open && !grid;

  useLayoutEffect(() => {
    const menu = list.current;
    const form = menu?.closest("form");
    if (!dropdown || !menu || !form) return;

    // Prefer covering the heading so the newest clues stay readable.
    const viewport = window.visualViewport;
    const play = form.closest(".game-page__play");
    const header = document.querySelector(".site-header");
    const nav = document.querySelector(".mobile-bottom-nav");
    const position = () => {
      const box = form.getBoundingClientRect();
      const top = viewport?.offsetTop ?? 0;
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const footer = nav?.getBoundingClientRect();
      const frame = play?.closest("[data-expanded]") ? play.getBoundingClientRect() : null;
      const above = box.top - Math.max(top, frame?.top ?? header?.getBoundingClientRect().bottom ?? 0) - 8;
      const below = Math.min(bottom, frame?.bottom ?? (footer?.height ? footer.top : bottom)) - box.bottom - 8;
      const clues = form.parentElement?.querySelector(".scriptle-history")?.getBoundingClientRect();
      const cluesBelow = clues && clues.top >= box.bottom;
      // Use the full opening above the field. Only drop across clues if there
      // isn't even room for two rows, and keep that fallback compact.
      const up = above >= below || above >= Math.min(menu.scrollHeight + 2, 2 * 44 + 2);
      const room = up ? above : cluesBelow ? Math.min(below, 3 * 44 + 2) : below;
      menu.dataset.side = up ? "above" : "below";
      menu.style.setProperty("--room", Math.max(0, room) + "px");
    };
    const dismiss = (event: PointerEvent) => {
      if (!form.contains(event.target as Node)) setView("closed");
    };
    position();
    const controller = new AbortController();
    const { signal } = controller;
    document.addEventListener("pointerdown", dismiss, { signal });
    header?.addEventListener("transitionend", position, { signal });
    play?.addEventListener("scroll", position, { signal });
    for (const target of [window, viewport]) {
      target?.addEventListener("scroll", position, { signal });
      target?.addEventListener("resize", position, { signal });
    }
    return () => controller.abort();
  }, [dropdown, query, view]);

  function choose(id: string, label: string) {
    setPickedId(id);
    setQuery(label);
    setView("closed");
    requestAnimationFrame(() => submit.current?.focus({ preventScroll: true }));
  }

  return <form className="scriptle-picker" onSubmit={e => {
    e.preventDefault();
    if (selected && !repeated) onGuess(selected);
  }} onBlur={e => {
    if (dropdown && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setView("closed");
  }} onKeyDown={e => {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      setView("closed");
      input.current?.focus({ preventScroll: true });
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const down = e.key === "ArrowDown";
      if (e.target === input.current) {
        e.preventDefault();
        if (!open) setView(query.trim() ? "filter" : "browse");
        const selector = down ? "button:first-child" : "button:last-child";
        requestAnimationFrame(() => list.current?.querySelector<HTMLButtonElement>(selector)?.focus());
      } else if (list.current?.contains(e.target as Node)) {
        e.preventDefault();
        const button = e.target as HTMLButtonElement;
        const next = down ? button.nextElementSibling : button.previousElementSibling;
        (next instanceof HTMLButtonElement ? next : input.current)?.focus();
      }
    }
  }}>
    <div className="scriptle-entry">
      <div className="scriptle-input">
        <input aria-label="Search people" autoComplete="off" ref={input}
          aria-controls={open ? names : undefined} aria-description={selected?.label}
          spellCheck={false} type="search" enterKeyHint="go" placeholder="Search"
          value={query} onChange={e => {
            setPickedId(undefined);
            setQuery(e.target.value);
            setView(e.target.value.trim() ? "filter" : initial);
          }} />
        {selected && !open && (selected.label.length > 12 || selected.label.toLowerCase() !== typed) &&
          <span className="scriptle-picked" aria-hidden="true">{selected.label}</span>}
        <button type="button" aria-label={view === "browse" ? "Hide names" : "Show all names"}
          aria-controls={open ? names : undefined} aria-expanded={view === "browse"}
          onClick={() => setView(view === "browse" ? "closed" : "browse")}>
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m4 7 6 6 6-6" />
          </svg>
        </button>
      </div>
      <button ref={submit} className="scriptle-primary" type="submit" disabled={!selected || repeated}>Guess</button>
    </div>
    {open && <div key={view + query} ref={list} id={names} role="group" aria-label="Available people"
      className={grid ? "scriptle-names" : "scriptle-menu"}>
      {view === "filter" && repeated ? <small role="status">Already guessed {selected?.label}. Try another name.</small> :
        ambiguous && !matches.length ? <small role="status">Already guessed. Try another name.</small> :
        !matches.length ? <small role="status">No matching names. Try another spelling.</small> :
        matches.map(p => <button type="button" key={p.id} aria-pressed={selected?.id === p.id}
          onClick={() => choose(p.id, p.label)}>
          {showMatch && selected.id === p.id && "Your guess · "}{p.label}
        </button>)}
    </div>}
  </form>;
}

function ClueRow({ id, person, answer, number }: { id?: string; person: Person; answer: Person; number: number }) {
  const clue = compare(person, answer);
  const sameInitial = initial(person) === initial(answer);
  const adjacent = Math.abs(eraGap(person, answer)) === 1;
  return <li id={id}>
    <h3><span>{number}</span>{person.label}</h3>
    <div className="scriptle-clues">
      <div data-clue={clue.name === "match" ? "match" : sameInitial ? "partial" : "different"}>
        <strong className="scriptle-initial">{initial(person)}</strong>
        {clue.name !== "match" && <small>{sameInitial ? "Same initial" : "Other initial"}</small>}
        <b>{clue.name === "match" ? "✓ Right person" :
          clue.name === "earlier" ? "↑ Earlier in A–Z" : "↓ Later in A–Z"}</b>
      </div>
      <div data-clue={clue.length}>
        <strong>{person.letters} letters</strong>
        <b>{clue.length === "match" ? "✓ Same length" :
          clue.length === "more" ? "↑ More letters" : "↓ Fewer letters"}</b>
      </div>
      <div data-clue={clue.gender}>
        <strong>{person.gender}</strong>
        <b>{clue.gender === "match" ? "✓ Same gender" : "× Other gender"}</b>
      </div>
      <div data-clue={clue.section}>
        <strong>{person.section}</strong>
        <small>{person.testament} Testament</small>
        <b>{clue.section === "match" ? "✓ Same section" :
          clue.section === "partial" ? "≈ Same testament" : "× Other testament"}</b>
      </div>
      <div data-clue={adjacent ? "partial" : clue.era}>
        <strong>{person.era}</strong>
        {adjacent && <small>One era away</small>}
        <b>{clue.era === "match" ? "✓ Same era" :
          clue.era === "earlier" ? "← Earlier era" : "→ Later era"}</b>
      </div>
      <div data-clue={clue.frequency}>
        <strong>{person.frequency.label}</strong>
        <small>{person.frequency.range} verses</small>
        <b>{clue.frequency === "match" ? "✓ Same range" :
          clue.frequency === "higher" ? "↑ More frequent" : "↓ Less frequent"}</b>
      </div>
    </div>
  </li>;
}

function ModeIcon({ daily }: { daily: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {daily ? <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18m-14 5h3" /></> :
      <path d="M12 12C9 8 8 7 6 7a5 5 0 0 0 0 10c4 0 8-10 12-10a5 5 0 0 1 0 10c-2 0-3-1-6-5Z" />}
  </svg>;
}
