import { useEffect, useRef, useState } from "react";
import { usePreviewLocation } from "../shared/site-map/current";
import { gameCards } from "./GameArt";
import { HubPage } from "../shared/HubPage";
import { previews } from "./previews";
import { GamePage } from "./GamePage";
import { useCover } from "./useCover";
import { categories, eligibleSubjects } from "./gameSubjects";
import { alphabet, board, draw, guess, limit, normalize, valid, wordPool } from "./hangman";
import "./hangman.css";
import { VerseUnscramble } from "./VerseUnscramble";

const parent = { title: "Word Games", to: "/games/word" };
const games = [previews.hangman, previews.verse];
const methods = ["Random", "Browse", "Custom"] as const;

export default function WordGamesPreview() {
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
  if (!playing) return <HubPage heading={parent.title} groups={[{ id: "word-games", items: gameCards(games) }]} />;
  if (playing === previews.verse) return <GamePage key={key} title={playing.name} parent={parent}
    help={<><p>Key Verses draws from SHK’s selections, including short passages. All Verses draws individual verses from the books in your chosen edition. Difficulty uses the word count in your chosen translation. Only puzzles with 3–35 words are included.</p><p>Try without hints, or reveal the book, chapter and verse in three steps. The finish screen shows how many hints you used. Repeated words are interchangeable. You’ll see the original punctuation when you finish.</p><p>Key Verse numbering adapts the <a href="https://github.com/nida-institute/versification">Copenhagen Alliance and Nida Institute maps</a> and <a href="https://www.STEPBible.org">STEP Bible</a> verse data for these editions. The adapted reference table is available under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p></>}
    instructions={<p>Tap a word to place it. Tap it again to return it. Choose Reorder, select a word and use the arrows to move it. You can also drag a word and release it where the gold line appears. The puzzle checks your answer automatically. Choose Give Up to read the verse, then Next verse to continue.</p>}
    related={[{title:previews.hangman.name,to:previews.hangman.url,playable:true}]}>
    <VerseUnscramble />
  </GamePage>;
  return <GamePage key={key} title="Hangman" parent={parent}
    help={<>
      <p>Random picks a word for you. For Browse or Custom, let one person set the answer privately, then pass the phone. Refreshing ends the round.</p>
      <p>People’s names adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. SHK selected the spellings. Matching names appear once.</p>
    </>}
    instructions={<p>Tap a letter or type it on your keyboard. A match reveals every copy of that letter. Spaces, numbers and punctuation are filled in. Solve the word or phrase before your sixth miss.</p>}
    related={[{title:"Book Order Quiz",to:"/games/quiz?preview=book-order",playable:true}]}>
    <Hangman />
  </GamePage>;
}

function Figure({ misses }: { misses: number }) {
  return <svg className="hangman-figure" viewBox="0 0 130 120" aria-hidden="true"
    strokeWidth="4" strokeLinecap="round" fill="none">
    <path stroke="#ebc583" d="M8 114h112M29 114V7h58v14M29 34L56 7"/>
    <g stroke="#fff6dc">
      {misses >= 1 && <circle cx="87" cy="34" r="12"/>}
      {["M87 46v31","M87 52L68 67","M87 52l19 15","M87 77L71 99","M87 77l16 22"].slice(0,Math.max(0,misses-1))
        .map(path => <path key={path} d={path}/>)}
    </g>
  </svg>;
}

type Stage = "setup" | "private" | "covered" | "pass" | "play" | "exit";
function Hangman() {
  const [method,setMethod] = useState<typeof methods[number]>("Random");
  const [allowed,setAllowed] = useState(categories);
  const [stage,setStage] = useState<Stage>("setup");
  const [word,setWord] = useState("");
  const [query,setQuery] = useState("");
  const [guesses,setGuesses] = useState("");
  const panel = useRef<HTMLElement>(null);
  const entries = eligibleSubjects(allowed);
  const words = wordPool(entries);
  const all = allowed.length === categories.length;
  const {misses,masked,won,done} = board(word,guesses);
  const playing = stage === "play" && !done;
  const last = guesses.at(-1);
  const matches = method === "Browse" ? wordPool(entries, query) : [];

  function go(next: Stage) {
    setStage(next);
    requestAnimationFrame(() => panel.current?.querySelector("h2")?.focus());
  }
  useCover(panel, () => { if (stage === "private") setStage("covered"); });
  function start() {
    setQuery("");
    setGuesses("");
    if (method === "Random") {
      const next = draw(words, word);
      if (!next) return;
      setWord(next);
      go("play");
    } else {
      setWord("");
      go("private");
    }
  }
  function handoff(answer: string) {
    setWord(normalize(answer));
    setQuery("");
    go("pass");
  }
  function reset() {
    setQuery("");
    setWord("");
    setGuesses("");
    go("setup");
  }
  useEffect(() => {
    if (!playing) return;
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.defaultPrevented ||
        document.querySelector("dialog[open]") || !panel.current?.contains(document.activeElement)) return;
      setGuesses(old => guess(word,old,event.key));
    }
    document.addEventListener("keydown",onKey);
    return () => document.removeEventListener("keydown",onKey);
  }, [playing,word]);

  return <section className="hangman" ref={panel}>
    {stage === "setup" ? <>
      <h2 tabIndex={-1}>Choose a word</h2>
      <div className="hangman-modes">{methods.map(m=><button key={m} aria-pressed={method===m}
        onClick={()=>setMethod(m)}>{m}</button>)}</div>
      <p>{method==="Random" ? "Guess a word picked for you." : "Choose the answer privately for another player."}</p>
      {method!=="Custom" && <fieldset>
        <legend>Categories</legend>
        <button aria-pressed={all} onClick={()=>setAllowed(all ? [] : categories)}>All categories {all ? "✓" : "+"}</button>
        <div className="hangman-categories">{categories.map(c=><label key={c}>
          <input type="checkbox" checked={allowed.includes(c)}
            onChange={e=>setAllowed(e.target.checked ? [...allowed,c] : allowed.filter(n=>n!==c))}/>{c}
        </label>)}</div>
        <small aria-live="polite">{words.length ? words.length+" possible answers" : "Choose a category."}</small>
      </fieldset>}
      <button className="hangman-main" disabled={method!=="Custom" && !words.length} onClick={start}>
        {method==="Random" ? "Start round" : "Choose privately"}</button>
    </> : stage === "private" ? <>
      <h2 tabIndex={-1}>{method==="Browse" ? "Pick a secret answer" : "Enter a secret answer"}</h2>
      <input value={query} autoComplete="off" spellCheck={false} maxLength={48}
        aria-label={method==="Browse" ? "Search words" : "Secret answer"}
        placeholder={method==="Browse" ? "Search words" : "Word or phrase"}
        onChange={e=>setQuery(e.target.value)}/>
      {method==="Browse" ? <div className="hangman-list">
        {!matches.length && <p>No matches</p>}
        {matches.map(w=><button key={w} onClick={()=>handoff(w)}>{w}</button>)}
      </div> : <>
        <small>Use A–Z and up to 48 characters. Numbers and punctuation will be visible.</small>
        <button className="hangman-main" disabled={!valid(query)} onClick={()=>handoff(query)}>Hide answer</button>
      </>}
      <button onClick={reset}>Back to setup</button>
    </> : stage === "covered" ? <>
      <h2 tabIndex={-1}>Screen covered</h2>
      <button onClick={()=>go("private")}>Resume privately</button>
    </> : stage === "pass" ? <>
      <h2 tabIndex={-1}>Pass the phone</h2>
      <p>The answer is hidden. Give the phone to the player guessing.</p>
      <button className="hangman-main" onClick={()=>go("play")}>Start guessing</button>
    </> : stage === "exit" ? <>
      <h2 tabIndex={-1}>Leave this round?</h2>
      <button className="hangman-main" onClick={()=>go("play")}>Keep playing</button>
      <button onClick={reset}>End round</button>
    </> : <>
      <div className="hangman-status">
        <Figure misses={misses}/>
        <div aria-live="polite">
          <h2 tabIndex={-1}>{done ? won ? "You solved it!" : "Out of guesses" : "Guess a letter"}</h2>
          <p>{misses} of {limit} misses</p>
          {!done && last && <small>{last} · {masked.includes(last) ? "Match" : "Miss"}</small>}
        </div>
      </div>
      {done ? <>
        <strong className="hangman-answer">{word}</strong>
        <button className="hangman-main" onClick={start}>{method==="Random" ? "Play again" : "Choose next answer"}</button>
        <button onClick={reset}>Change settings</button>
      </> : <>
        <div className="hangman-word" aria-live="polite" aria-label={masked.replaceAll("_"," blank ")} role="img">
          {masked.split(" ").map((part,i)=><span key={i} aria-hidden="true">{[...part].map((c,j)=>
            <b key={j}>{c}</b>)}</span>)}
        </div>
        <div className="hangman-keys">{[...alphabet].map(c=>
          <button key={c} aria-disabled={guesses.includes(c)} data-hit={masked.includes(c)}
            onClick={e=>{e.currentTarget.focus();setGuesses(old=>guess(word,old,c));}}>{c}</button>)}</div>
        <button onClick={()=>go("exit")}>Leave round</button>
      </>}
    </>}
  </section>;
}
