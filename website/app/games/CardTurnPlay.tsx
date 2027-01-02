import { useEffect, useEffectEvent, useState } from "react";
import { activeSide, canFinish, handSizes, playCard, shownPrompt, sketchSeconds, startCardTurns, turnSeconds, type CardAction, type CardTurns } from "./cardTurns";
import "./passphrase.css";

export function CardModes({ reverse, setReverse }: { reverse: boolean; setReverse: (reverse: boolean) => void }) {
  return <div className="phrase-pair phrase-modes" role="group" aria-label="Game mode">
    <button aria-pressed={!reverse} onClick={() => setReverse(false)}>Classic</button>
    <button aria-pressed={reverse} onClick={() => setReverse(true)}>Reverse</button>
  </div>;
}

// Both Classic Passphrase and the optional turn limits use an absolute deadline.
// Recheck on tab return even if the browser suspended its timer.
export function useTurnClock(deadline: number | null | undefined, advance: (now: number) => void) {
  const tick = useEffectEvent(() => advance(Date.now()));
  useEffect(() => {
    if (deadline == null) return;
    const timer = window.setInterval(tick, 100);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline]);
}

export function useCardTurns(feedback: (correct: boolean) => void, timing: "turn" | "sketch") {
  const [game, setGame] = useState<CardTurns>();
  const [cards, setCards] = useState(3);
  const [seconds, setSeconds] = useState(timing === "sketch" ? 0 : 60);
  const [timeSelected, setTimeSelected] = useState(false);
  const timed = timing === "sketch" ? seconds > 0 : timeSelected;
  const deadline = game?.clock?.deadline;

  useTurnClock(deadline, now => setGame(current => current && playCard(current, "tick", now)));

  function start(prompts: string[], teams: boolean, view: CardTurns["view"] = "outward") {
    const limit = timed ? { seconds, cards: timing === "sketch" ? cards : undefined } : cards;
    setGame(startCardTurns(prompts, limit, teams, view));
  }
  function act(action: CardAction) {
    if (!game) return;
    const next = playCard(game, action);
    if (next.correct > game.correct) feedback(true);
    setGame(next);
  }

  const count = <label>Cards per turn<select value={cards} onChange={e => setCards(Number(e.target.value))}>
    {handSizes.map(n => <option key={n}>{n}</option>)}
  </select></label>;
  const settings = timing === "sketch" ? <div className="phrase-pair phrase-limit">
    {count}
    <label>Sketch timer<select value={seconds} onChange={e => setSeconds(Number(e.target.value))}>
      <option value={0}>Off</option>
      {sketchSeconds.map(n => <option key={n} value={n}>{n} seconds</option>)}
    </select></label>
  </div> : <div className="phrase-pair phrase-limit">
    <div>Turn limit
      <div className="phrase-pair phrase-modes" role="group" aria-label="Turn limit">
        <button aria-pressed={!timed} onClick={() => setTimeSelected(false)}>Cards</button>
        <button aria-pressed={timed} onClick={() => setTimeSelected(true)}>Time</button>
      </div>
    </div>
    {timed ? <label>Seconds per turn<select value={seconds} onChange={e => setSeconds(Number(e.target.value))}>
      {turnSeconds.map(n => <option key={n}>{n}</option>)}
    </select></label> : count}
  </div>;
  return { game, start, act, reset: () => setGame(undefined), timed, settings };
}

function resultSummary({ clock, turn, teams, index, scores }: CardTurns) {
  const count = (n: number, unit: string) => n + " " + unit + (n === 1 ? "" : "s");
  const timedTurn = clock?.scope === "turn";
  if (teams) return "Each team played " + (timedTurn ? count(turn / 2, "turn") : count(index / 2, "card")) + ".";
  if (timedTurn) return "Together you guessed " + count(scores.A, "card") + " in " + count(turn, "turn") + ".";
  return "Together you guessed " + scores.A + " out of " + index + ".";
}

export function CardTurnPlay({ game, act, leave, replay, performer, instruction }: {
  performer: string; instruction: string;
  game: CardTurns; act: (action: CardAction) => void; leave: () => void; replay: () => void;
}) {
  const { stage, scores, turn, teams, played, cardsPerTurn, correct, clock, timedOut } = game;
  const sketch = clock?.scope === "sketch";
  const seconds = clock?.seconds || clock?.duration;
  const expired = clock?.seconds === 0;
  const side = activeSide(game);
  const active = stage === "ready" || stage === "showing" || stage === "hidden";
  const classic = game.view === "private";
  const turnLabel = teams ? "Round " + Math.ceil(turn / 2) : "Turn " + turn;
  const winner = scores.A === scores.B ? "It’s a tie!" : scores.A > scores.B ? "Team A wins!" : "Team B wins!";
  return <>
    <small className="phrase-round">{classic ? "Classic" : "Reverse"} · {turnLabel}
      {active && (cardsPerTurn === null ? <> · {correct} correct</> : <> · {sketch ? "Sketch" : "Card"} {played + 1} of {cardsPerTurn}</>)}
    </small>
    {teams ? <div className="phrase-pair phrase-scores">{(["A", "B"] as const).map(team =>
      <div className="phrase-score" key={team} data-active={active && side === team}>
        Team {team} <b>{scores[team]}</b>
      </div>)}</div> :
      <div className="phrase-score phrase-scores">Group score <b>{scores.A}</b></div>}
    {active && clock && <div className="phrase-clock" data-urgent={clock.deadline != null && clock.seconds <= 5}>
      <time>{seconds}s</time>
      <progress aria-label="Seconds left" max={clock.duration} value={seconds} />
    </div>}
    {stage === "finished" ? <>
      <h2 tabIndex={-1}>{teams ? winner : "Game complete!"}</h2>
      <p>{resultSummary(game)}</p>
      <button className="phrase-main" onClick={replay}>Play again</button>
      <button onClick={leave}>Change settings</button>
    </> : stage === "between" ? <>
      <h2 tabIndex={-1}>{teams && <>Team {side} · </>}{expired ? "Time’s up!" : "Turn complete"}</h2>
      <p>{correct} correct · {played - correct - timedOut} passed{timedOut > 0 && <> · {timedOut} timed out</>}</p>
      <button className="phrase-main" onClick={() => act("next")}>
        {!teams ? "Next player" : side === "A" ? "Next team" : "Next round"}
      </button>
      {canFinish(game) ? <button onClick={() => act("finish")}>Finish game</button> :
        <small>Pass the covered phone to Team B’s {classic ? performer : "guesser"}.</small>}
    </> : <>
      {stage === "ready" ? <>
        <h2 tabIndex={-1}>{teams ? "Team " + side + " · " : ""}{expired && "Time’s up! "}{classic ? "Only the " + performer + " looks" : "Face the screen out"}</h2>
        {clock?.deadline != null ? <p>
          {classic ? "Read your next card privately." : "Face the screen away from the guesser to show the same card."}
          <br />The clock is still running.
        </p> : sketch ? <p>Get ready to draw. Tap Show subject to start this sketch’s timer.</p> : <p>{classic ? "Read your card privately. Hide it before you put the phone down." :
          "One guesser holds the phone for the whole turn. Have someone else tap Show subject."}
          {clock && <><br />The clock starts when you show the first subject.</>}
        </p>}
        <button className="phrase-main" onClick={() => act("show")}>Show subject</button>
      </> : <>
        <h2 tabIndex={-1}>{teams ? "Team " + side + " · " : ""}{instruction}</h2>
        {stage === "hidden" ? <strong className="phrase-card phrase-hidden">Subject hidden</strong> :
          <strong className="phrase-card" aria-live="off">{shownPrompt(game)}</strong>}
        <div className="phrase-pair">
          <button onClick={() => act("pass")}>Pass</button>
          <button className="phrase-main" onClick={() => act("correct")}>Correct</button>
        </div>
      </>}
      <div className="phrase-pair phrase-controls">
        {stage === "showing" && <button className={classic ? "phrase-cover" : undefined} onClick={() => act("cover")}>Hide subject</button>}
        {stage === "hidden" && <button onClick={() => act("show")}>Show again</button>}
        <button onClick={leave}>End game</button>
      </div>
    </>}
  </>;
}
