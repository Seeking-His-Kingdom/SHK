import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { TranslationPicker } from "../shared/TranslationPicker";
import { useGameSession, useGameFinished } from "./useGameSession";
import { useGameFeedback } from "./useGameFeedback";
import type { AnswerFeedback } from "../shared/answerAudio";
import { GamePage } from "./GamePage";
import { relatedCards } from "./GameArt";
import { previews } from "./previews";
import { readPuzzle, useStartingEdition } from "./verseLibrary";
import { reference, tokens, type Passage } from "./versePuzzle";
import { createDeck, editionChoices, editionDetails, selections, supportsKeys, type Edition, type Selection, type Source } from "./verseSelections";
import { amounts, assist, guess, recallLine, remaining, startRecall, type Amount } from "./verseRecall";
import "./restore-verse.css";

const translations = editionChoices.filter(e => e.language.startsWith("en") && supportsKeys(e.id));
const sources: Source[] = ["Key Verses", "All Verses"];

export function RestoreVerse() {
  const { feedback, tool } = useGameFeedback();
  const initial = useStartingEdition();
  const [edition, setEdition] = useState<Edition>(translations.some(e => e.id === initial) ? initial : "kjv");
  const [source, setSource] = useState<Source>("Key Verses");
  const [amount, setAmount] = useState<Amount>("A few");
  const [passage, setPassage] = useState<Passage>();
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState<Selection>();
  const setup = useRef<HTMLHeadingElement>(null);
  const request = useRef(0);
  const draw = useRef<ReturnType<typeof createDeck> | null>(null);
  const pool = useMemo(() => selections(edition, source, "All"), [edition, source]);

  function settings() {
    request.current++;
    setPassage(undefined);
    draw.current = null;
    setRetry(undefined);
    setLoading(false);
    requestAnimationFrame(() => setup.current?.focus());
  }

  const back = useGameSession(!!passage || loading || !!retry, settings,
    passage && !loading && !retry ? "live" : "idle");

  async function start() {
    if (loading || !pool.length) return;
    const current = ++request.current;
    draw.current ??= createDeck(pool);
    const selected = retry ?? draw.current();
    setLoading(true);
    setRetry(undefined);
    try {
      const result = await readPuzzle(edition, selected.id);
      if (current !== request.current) return;
      if (tokens(result.text).length !== selected.count) throw Error("Verse text changed");
      setPassage(result);
    } catch {
      if (current === request.current) setRetry(selected);
    } finally {
      if (current === request.current) setLoading(false);
    }
  }

  return <GamePage title={previews.restore.name} parent={{ title: "Word Games", to: "/games/word" }}
    related={relatedCards("restore")}
    help={<>
      <p>Key Verses uses SHK’s selections. All Verses draws individual verses from the chosen translation. Each passage is 3–35 words long. The reference stays visible.</p>
      <p>Adapted passage numbering uses <a href="https://github.com/nida-institute/versification">Copenhagen Alliance and Nida Institute maps</a> and <a href="https://www.STEPBible.org">STEP Bible</a> verse data under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
    </>}
    instructions={<>
      <p>Enter a missing word or a phrase in any order. Press Enter or Check to fill every matching blank. Capitalization and punctuation don’t count.</p>
      <p>Show lengths gives a letter count for each blank. Then you can reveal one word at a time. Each distinct word counts once. Revealed words are tracked separately.</p>
    </>}>
    <section className="restore-play">
      {tool}
      {loading || retry ? <>
        <h2 role="status">{loading ? "Finding a passage…" : "Couldn’t load this passage"}</h2>
        {retry && <button className="restore-main" onClick={start}>Try again</button>}
      </> : passage ? <Practice key={reference(passage, 3)} passage={passage} amount={amount} edition={edition} next={start} feedback={feedback} /> : <>
        <h2 ref={setup} tabIndex={-1}>Restore the verse</h2>
        <p>Fill the blanks from memory, one word or a phrase at a time.</p>
        <fieldset><legend>Choose verses</legend>
          {sources.map(s => <button key={s} onClick={() => setSource(s)} aria-pressed={source === s}>{s}</button>)}
        </fieldset>
        <TranslationPicker editions={translations} value={edition} onChange={id => setEdition(id as Edition)} />
        <fieldset><legend>Words to hide</legend>
          {amounts.map(a => <button key={a} onClick={() => setAmount(a)} aria-pressed={amount === a}>{a}</button>)}
        </fieldset>
        <p>{pool.length.toLocaleString("en-US")} passages available</p>
        <button className="restore-main" disabled={!pool.length} onClick={start}>Start puzzle</button>
      </>}
      {(loading || retry || passage) && <button className="restore-link" onClick={back}>Change settings</button>}
    </section>
  </GamePage>;
}

function Practice({ passage, amount, edition, next, feedback }: {
  passage: Passage; amount: Amount; edition: Edition; next: () => void; feedback: AnswerFeedback;
}) {
  const [round, setRound] = useState(() => startRecall(passage.text, amount));
  const [value, setValue] = useState("");
  const [notice, setNotice] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const left = remaining(round);
  const done = !left.length;
  useGameFinished(done);
  const { short, language } = editionDetails[edition];
  const source = reference(passage, 3);
  const total = round.hidden.length;

  useLayoutEffect(() => {
    heading.current?.focus();
  }, [done]);

  function check() {
    if (!value.trim()) return;
    const updated = guess(round, value);
    if (updated === round) {
      feedback(false);
      setNotice("No new matches. Try another word.");
      field.current?.select();
      return;
    }
    feedback(true, remaining(updated).length === 0);
    setRound(updated);
    setValue("");
    const added = updated.found.length - round.found.length;
    setNotice(added === 1 ? "One word restored." : added + " words restored.");
    field.current?.focus();
  }

  return <>
    <div className="restore-caption">
      <span>{short}</span>
      <h2 ref={heading} tabIndex={-1}>{source}</h2>
      <span>{total - left.length} / {total}</span>
    </div>
    <div className="restore-progress" aria-hidden="true">
      <span style={{ width: 100 * round.found.length / total + "%" }} />
      <span style={{ width: 100 * round.given.length / total + "%" }} />
    </div>
    <blockquote lang={language}>
      {recallLine(passage.text, round).map((part, i) => {
        if (part.kind === "plain") return part.text;
        if (part.kind === "blank") return <span key={i} className="restore-gap">{part.prefix}
          <span role="img" aria-label={part.length ? "Missing word, " + part.length + (part.length === 1 ? " letter" : " letters") : "Missing word"}
            style={part.length ? { width: Math.max(1.2, part.length * .55) + "em" } : undefined}>{part.length}</span>{part.suffix}</span>;
        return <span key={i} className={"restore-" + part.kind}>{part.text}</span>;
      })}
    </blockquote>
    {done ? <>
      <p role="status">{round.found.length === total ? "All words restored!" : "Passage complete"} · {round.found.length} from memory · {round.given.length} revealed{round.lengths && " · Lengths shown"}</p>
      <div className="restore-hints">
        <button onClick={() => {
          setRound(startRecall(passage.text, amount));
          setNotice("");
          setValue("");
        }}>Practice again</button>
        <button className="restore-main" onClick={next}>Next verse</button>
      </div>
    </> : <>
      <form onSubmit={e => { e.preventDefault(); check(); }}>
        <input ref={field} value={value} onChange={e => { setValue(e.target.value); setNotice(""); }}
          aria-label="Missing word or phrase" placeholder="Word or phrase" autoComplete="off"
          autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={640} />
        <button className="restore-main" disabled={!value.trim()} type="submit">Check</button>
      </form>
      <p role="status">{notice || "Enter words in any order. Repeated words fill together."}</p>
      <div className="restore-hints">
        <button onClick={() => {
          setRound(assist(round));
          setValue("");
          setNotice(round.lengths ? "One word revealed." : "Each blank now shows its letter count.");
        }}>{round.lengths ? "Reveal a word" : "Show lengths"}</button>
        <button onClick={() => setRound(assist(round, true))}>Show answer</button>
      </div>
    </>}
  </>;
}
