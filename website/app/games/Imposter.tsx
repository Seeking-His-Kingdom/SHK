import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { relatedCards } from "./GameArt";
import { GamePage } from "./GamePage";
import { eligibleSubjects } from "./gameSubjects";
import {
  advance, cardText, choices, deal, maxImposters, maxPlayers, minPlayers, suggestedCount,
  type Action, type Mode, type Round,
} from "./imposterRound";
import { previews } from "./previews";
import { SubjectCategories } from "./SubjectCategories";
import { useCover } from "./useCover";
import { useGameSession } from "./useGameSession";
import "./imposter.css";

function Count({ label, value, min, max, change }: {
  label: string; value: number; min: number; max: number; change: (value: number) => void;
}) {
  return <div className="imposter-count" role="group" aria-label={label}>
    <strong>{label}</strong>
    <button aria-label={"Fewer " + label.toLowerCase()} disabled={value <= min} onClick={() => change(value - 1)}>−</button>
    <output aria-label={label}>{value}</output>
    <button aria-label={"More " + label.toLowerCase()} disabled={value >= max} onClick={() => change(value + 1)}>+</button>
  </div>;
}

function Play({ round, act, replay, exit }: {
  round: Round; act: (action: Action) => void; replay: () => void; exit: () => void;
}) {
  const { stage, player, players, imposters } = round;
  const count = imposters.length;
  if (stage === "results") return <>
    <h2 tabIndex={-1}>{count === 1 ? "The imposter" : "The imposters"}</h2>
    <div className="imposter-card">
      <strong>{count === 1 ? "Player " : "Players "}{imposters.join(", ")}</strong>
      <dl>
        <div><dt>Group word</dt><dd>{round.words[0]}</dd></div>
        <div><dt>{round.words[1] ? "Decoy word" : "Imposter card"}</dt><dd>{round.words[1] ?? "No word"}</dd></div>
      </dl>
    </div>
    <button className="imposter-primary" onClick={replay}>Play again</button>
    <button onClick={exit}>Change settings</button>
  </>;

  const card = cardText(round);
  const action = (label: string, next: Action) =>
    <button key={next} className="imposter-primary" onClick={e => { if (e.detail <= 1) act(next); }}>{label}</button>;
  return <>
    {stage === "clues" ? <>
      <span className="imposter-tag">Give clues</span>
      <h2 tabIndex={-1}>Player {round.starter} starts</h2>
      <p>Go clockwise. Give one short clue each without saying the word. Listen for clues that don’t quite fit.</p>
      {action("Discuss and vote", "vote")}
    </> : stage === "vote" ? <>
      <span className="imposter-tag">Group vote</span>
      <h2 tabIndex={-1}>{count === 1 ? "Who’s the imposter?" : "Who are the " + count + " imposters?"}</h2>
      <p>Discuss the clues and vote aloud. Agree on {count === 1 ? "one player" : count + " players"} before revealing the cards.</p>
      {action("Reveal results", "reveal")}
    </> : <>
      <span className="imposter-tag">Player {player} of {players}</span>
      <div className="imposter-card" data-covered={!card || undefined}>
        <h2 tabIndex={-1}>{card ? "Your card" : player === 1 ? "Ready, Player 1?" : "Pass to Player " + player}</h2>
        {card ? <strong aria-live="off">{card}</strong> :
          <p>{player === 1 ? "Count off clockwise from 1. " : ""}Only Player {player} should look.</p>}
      </div>
      {card ? action(player === players ? "Hide and start clues" : "Hide and pass", "pass") : action("Show my card", "show")}
    </>}
    <button className="imposter-exit" onClick={() => { act("cover"); exit(); }}>End game</button>
  </>;
}

export function Imposter() {
  const [mode, setMode] = useState<Mode>("No Word");
  const [players, setPlayers] = useState(6);
  const [count, setCount] = useState(suggestedCount(players));
  const [allowed, setAllowed] = useState(["People", "Things", "Events"]);
  const [round, setRound] = useState<Round>();
  const panel = useRef<HTMLElement>(null);
  const pool = useMemo(() => choices(mode, eligibleSubjects("passphrase", allowed)), [mode, allowed]);
  const exit = useGameSession(!!round, () => setRound(undefined), round?.stage === "results" ? "idle" : undefined);

  function start() {
    setRound(deal(players, count, pool, round?.words));
  }
  function act(action: Action) {
    setRound(current => current && advance(current, action));
  }
  useCover(panel, () => act("cover"));
  useLayoutEffect(() => {
    if (!round || (document.activeElement !== document.body && !panel.current?.contains(document.activeElement))) return;
    panel.current?.querySelector("h2")?.focus();
  }, [round]);

  return <GamePage title={previews.imposter.name} parent={{ title: "Group Games", to: "/games/group" }}
    related={relatedCards("imposter")}
    instructions={<>
      <p>Include everyone in the player count. No host is needed. Count off clockwise from 1 and remember your number.</p>
      <p>Pass one phone around. Look at your card privately, then hide it before passing. Most players share a word.</p>
      <p><strong>No Word.</strong> If your card says you’re the imposter, bluff your way through the clues.</p>
      <p><strong>Decoy Word.</strong> Imposters share a different, related word. Everyone sees just a word. Even you could be an imposter.</p>
      <p>The phone picks who starts. Go clockwise, giving one short clue each without saying the word. Discuss and vote aloud for as many players as there are imposters. Reveal the results together.</p>
    </>}
    help={<>
      <p>Changing the player count suggests one imposter per four players, with at least one. Adjust the count as long as most players keep the group word.</p>
      <p>Try a clue that fits your word without giving it away. If you have no word and go first, keep your clue broad.</p>
      <p>Opening Help or switching away hides your card. Only the current player can look again before passing.</p>
      <p>Decoy Word uses selected pairs from the same category. Either word can be the group word.</p>
      <p>Names adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. SHK selected and shortened labels.</p>
    </>}>
    <section className="imposter" ref={panel} data-stage={round?.stage ?? "setup"}>
      {round ? <Play round={round} act={act} replay={start} exit={exit} /> : <>
        <div className="imposter-settings">
          <div className="imposter-modes" role="group" aria-label="Game mode">
            {(["No Word", "Decoy Word"] as const).map(name =>
              <button key={name} aria-pressed={name === mode} onClick={() => setMode(name)}>{name}</button>)}
          </div>
          <p>{mode === "No Word" ? "Most players share a word. Imposters know their role and bluff without a word." :
            "Imposters get a related word. Nobody knows which word is the decoy."}</p>
          <div className="imposter-counts">
            <Count label="Players" value={players} min={minPlayers} max={maxPlayers}
              change={n => { setPlayers(n); setCount(suggestedCount(n)); }} />
            <Count label="Imposters" value={count} min={1} max={maxImposters(players)} change={setCount} />
          </div>
          <small>{players - count} share a word · {suggestedCount(players)} {suggestedCount(players) === 1 ? "imposter" : "imposters"} suggested</small>
        </div>
        <SubjectCategories selected={allowed} onChange={setAllowed} />
        {!pool.length && <p role="status">{allowed.length ? "Choose another category for a decoy pair." : "Choose at least one category."}</p>}
        <button className="imposter-primary" disabled={!pool.length} onClick={start}>Start game</button>
      </>}
    </section>
  </GamePage>;
}
