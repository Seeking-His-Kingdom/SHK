import { useId, useLayoutEffect, useRef, useState } from "react";
import { SeeScripture } from "../shared/SeeScripture";
import { GamePage } from "./GamePage";
import { sections } from "./bookOrder";
import { previews } from "./previews";
import { findChoices, localDay, type Mode } from "./triviaRound";
import {
  compare, dailyRound, eras, frequencyBands, guessLimit, makeRoster, outcome, randomRound, submitGuess,
  type Person, type Round,
} from "./scriptleRound";
import "./scriptle.css";

const people = makeRoster(sections);
const alphabetical = [...people].sort((a, b) => a.label.localeCompare(b.label));
const modes: Mode[] = ["Unlimited", "Daily"];

export function Scriptle({ dailyEntry = false }: { dailyEntry?: boolean }) {
  const parent = dailyEntry ? { title: "Daily Games", to: "/games/daily" } :
    { title: "Quiz Games", to: "/games/quiz" };
  return <GamePage parent={parent} title="Scriptle"
    help={<>
      <p>Each tile describes your guess. Green means a match. Yellow means the same testament but a different section. Red means a different testament, role or gender.</p>
      <p><strong>Story era</strong> uses the selected passage. Follow ← for an earlier era or → for a later one. The order is {eras.join(" → ")}.</p>
      <p><strong>Name length</strong> counts letters in the displayed name. Skip spaces and anything in parentheses. Follow ↑ for more letters or ↓ for fewer.</p>
      <p><strong>Frequency</strong> counts distinct verses that BibleData links to each person, including alternate names and titles. Each verse counts once. Arrows point to a higher or lower group. A green tile means the same group.</p>
      <ul className="scriptle-bands">
        {frequencyBands.map(band => <li key={band.min}><strong>{band.label}</strong> {band.range} verses</li>)}
      </ul>
      <p>For example, Peter and Paul are both apostles. If you guess Peter and the answer is Paul, look for a later era and fewer letters.</p>
      <p>People and verse counts adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. SHK selected the names, roles and passages for this playtest.</p>
    </>}
    instructions={<>
      <p>Find the hidden person in six guesses. Pick a name or search for one, then tap Guess. Use the six clues to narrow your next choice. Arrows point toward the answer. Your newest guess appears first.</p>
      <p>Unlimited gives you a new person each round. Daily uses your device’s date. You can switch between the two rounds without losing your guesses on this page.</p>
    </>}
    related={[previews.trivia, previews.order, previews.mentioned].map(g => ({ title: g.name, to: g.url, playable: true }))}>
    <Board initialMode={dailyEntry ? "Daily" : "Unlimited"} />
  </GamePage>;
}

function Board({ initialMode }: { initialMode: Mode }) {
  const [mode, setMode] = useState(initialMode);
  const [rounds, setRounds] = useState<Record<Mode, Round>>(() => ({
    Unlimited: randomRound(people), Daily: dailyRound(people, localDay(new Date())),
  }));
  const latest = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const round = rounds[mode];
  const { answer, guesses } = round;
  const status = outcome(round);
  const left = guessLimit - guesses.length;
  const playing = status === "playing";
  const won = status === "won";

  function focusRound() {
    requestAnimationFrame(() => {
      const el = heading.current;
      el?.focus({ preventScroll: true });
      el?.closest(".scriptle")?.scrollIntoView({ block: "start" });
    });
  }

  function update(next: Round) {
    setRounds({ ...rounds, [mode]: next });
    focusRound();
  }

  return <section className="scriptle" aria-label="Scriptle">
    <div className="scriptle-modes" role="group" aria-label="Game mode">
      {modes.map(m => <button key={m} type="button" aria-pressed={mode === m}
        onClick={() => setMode(m)}>
        <ModeIcon daily={m === "Daily"} />{m}
      </button>)}
    </div>
    <div className="scriptle-heading">
      <span aria-hidden="true" className="scriptle-seal">{playing ? "?" : won ? "✓" : "×"}</span>
      <div>
        <h2 ref={heading} tabIndex={-1} aria-describedby={guesses.length ? latest : undefined}>{playing ? "Who am I?" : won ? "You found me!" : "Out of guesses"}</h2>
        <div>{playing ? left+" "+(left === 1 ? "guess" : "guesses")+" left" :
          won ? "Solved in "+guesses.length+(guesses.length === 1 ? " guess" : " guesses") : "Answer revealed"}</div>
      </div>
    </div>
    {playing ? <>
      {!guesses.length && <p className="scriptle-intro">Compare section, role, era, name length, frequency and gender. Arrows point toward the answer.</p>}
      <Picker key={mode+guesses.length} guesses={guesses}
        onGuess={person => update(submitGuess(round, person))} />
    </> : <>
      <div className="scriptle-solution" id={latest}>
        <h3>{answer.label}</h3>
        <div>{answer.section} · {answer.role}</div>
        <div>{answer.era} · {answer.letters} letters · {answer.gender}</div>
        <div className="scriptle-count">{answer.frequency.label} · {answer.verses} verses</div>
        <div className="scriptle-readings">
          <SeeScripture source={answer.story} />
          {answer.roleRef && <SeeScripture label="Role" source={answer.roleRef} />}
        </div>
      </div>
      <button type="button" className="scriptle-primary" onClick={() =>
        update(mode === "Daily" ? dailyRound(people, localDay(new Date())) : randomRound(people, answer))}>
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
  const available = alphabetical.filter(p => !guesses.some(g => g.id === p.id));
  const matches = view === "filter" ? findChoices(available, query.replace(/[^a-z0-9]+/gi, " ")) : available;
  const typed = query.trim().toLowerCase();
  const selected = alphabetical.find(p =>
    [p.label, ...p.aliases ?? []].some(name => name.toLowerCase() === typed));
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
      const up = above >= Math.min(menu.scrollHeight + 2, 3 * 44 + 2) || above >= below;
      menu.dataset.side = up ? "above" : "below";
      menu.style.setProperty("--room", Math.max(0, up ? above : below) + "px");
    };
    const dismiss = (event: PointerEvent) => {
      if (!form.contains(event.target as Node)) setView("closed");
    };
    position();
    const controller = new AbortController();
    const { signal } = controller;
    document.addEventListener("pointerdown", dismiss, { signal });
    play?.addEventListener("scroll", position, { signal });
    for (const target of [window, viewport]) {
      target?.addEventListener("scroll", position, { signal });
      target?.addEventListener("resize", position, { signal });
    }
    return () => controller.abort();
  }, [dropdown, query, view]);

  function choose(label: string) {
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
        if (!open) setView("browse");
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
        !matches.length ? <small role="status">No matching names. Try another spelling.</small> :
        matches.map(p => <button type="button" key={p.id} aria-pressed={selected?.id === p.id}
          onClick={() => choose(p.label)}>
          {showMatch && selected.id === p.id && "Your guess · "}{p.label}
        </button>)}
    </div>}
  </form>;
}

function ClueRow({ id, person, answer, number }: { id?: string; person: Person; answer: Person; number: number }) {
  const clue = compare(person, answer);
  return <li id={id}>
    <h3><span>{number}</span>{person.label}</h3>
    <div className="scriptle-clues">
      <div data-clue={clue.section}>
        <strong>{person.section}</strong>
        <small>{person.testament} Testament</small>
        <b>{clue.section === "match" ? "✓ Same section" :
          clue.section === "partial" ? "≈ Same testament" : "× Other testament"}</b>
      </div>
      <div data-clue={clue.role}>
        <strong>{person.role}</strong>
        <b>{clue.role === "match" ? "✓ Same role" : "× Different role"}</b>
      </div>
      <div data-clue={clue.era}>
        <strong>{person.era}</strong>
        <b>{clue.era === "match" ? "✓ Same era" :
          clue.era === "earlier" ? "← Earlier era" : "→ Later era"}</b>
      </div>
      <div data-clue={clue.length}>
        <strong>{person.letters} letters</strong>
        <b>{clue.length === "match" ? "✓ Same length" :
          clue.length === "more" ? "↑ More letters" : "↓ Fewer letters"}</b>
      </div>
      <div data-clue={clue.frequency}>
        <strong>{person.frequency.label}</strong>
        <small>{person.frequency.range} verses</small>
        <b>{clue.frequency === "match" ? "✓ Same range" :
          clue.frequency === "higher" ? "↑ More frequent" : "↓ Less frequent"}</b>
      </div>
      <div data-clue={clue.gender}>
        <strong>{person.gender}</strong>
        <b>{clue.gender === "match" ? "✓ Same gender" : "× Other gender"}</b>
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
