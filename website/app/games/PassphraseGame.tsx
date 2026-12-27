import { useTimerSound } from "./useTimerSound";
import { useEffect, useRef, useState } from "react";
import { books, shuffle } from "./bookOrder";
import { advance, clockDurations, defaultClocks, opponent, startMatch, type Match } from "./passphrase";
import { catalog, subjects } from "./twenty";
import { useCover } from "./useCover";
import "./passphrase.css";

const categories = [...Object.keys(subjects), "Bible books"];

export function Passphrase() {
  const [shared,setShared] = useState(true);
  const [duration,setDuration] = useState(defaultClocks);
  const [target,setTarget] = useState(5);
  const [allowed,setAllowed] = useState(categories);
  const [game,setGame] = useState<Match>();
  const [covered,setCovered] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const clock = shared ? "shared" : "individual";
  const seconds = duration[clock];
  const stage = game?.stage;
  const deadline = game?.deadline;
  const running = deadline != null;
  const sound = useTimerSound("passphrase", seconds, deadline, game?.seconds === 0);
  const prompts = catalog(allowed, books).map(entry =>
    entry.category === "Bible books" ? "Book of " + entry.name : entry.name);

  function start() {
    setCovered(false);
    setGame(startMatch({shared, seconds, target}, shuffle(prompts)));
  }

  function act(action: Parameters<typeof advance>[1]) {
    const now = Date.now();
    setGame(current => current && advance(current, action, now));
    if (action !== "end" && action !== "cancel") setCovered(false);
  }

  useCover(panel, () => { if (stage === "clue") setCovered(true); });
  useEffect(() => {
    if (deadline == null) return;
    function tick() {
      const now = Date.now();
      setGame(current => current && advance(current, "tick", now));
    }
    const timer = window.setInterval(tick, 100);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline]);

  useEffect(() => {
    if (stage) panel.current?.querySelector("h2")?.focus({preventScroll:true});
  }, [stage, game?.hold]);

  const play = game && (game.stage === "handoff" || game.stage === "clue");
  return <section className="phrase" data-stage={!game ? "setup" : game.hold ? "hold" : game.stage}
    ref={panel} onClickCapture={sound.unlock}>
    {sound.button}
    {!game ? <>
      <h2 className="phrase-choose">Choose a clock</h2>
      <div className="phrase-pair">
        <button aria-pressed={shared} onClick={()=>setShared(true)}>Shared</button>
        <button aria-pressed={!shared} onClick={()=>setShared(false)}>Individual</button>
      </div>
      <p>{shared ? "One countdown keeps running as you pass the phone." :
        "Each player gets a fresh clock when they reveal their subject."}</p>
      <div className="phrase-pair">
        <label>Seconds<select value={seconds} onChange={e=>setDuration({...duration,[clock]:Number(e.target.value)})}>
          {clockDurations.map(n=><option key={n}>{n}</option>)}
        </select></label>
        <label>First to<select value={target} onChange={e=>setTarget(Number(e.target.value))}>
          {[1,3,5,7,10].map(n=><option key={n}>{n}</option>)}
        </select></label>
      </div>
      <fieldset><legend>Subjects</legend>
        <button aria-pressed={allowed.length===categories.length}
          onClick={()=>setAllowed(allowed.length===categories.length ? [] : categories)}>
          All categories {allowed.length===categories.length ? "✓" : "+"}
        </button>
        <div className="phrase-pair">{categories.map(c=><label key={c}>
          <input type="checkbox" checked={allowed.includes(c)}
            onChange={e=>setAllowed(e.target.checked ? [...allowed,c] : allowed.filter(n=>n!==c))}/>{c}
        </label>)}</div>
      </fieldset>
      {!allowed.length && <p>Choose at least one category.</p>}
      <button className="phrase-main" disabled={!allowed.length} onClick={start}>Start game</button>
    </> : <>
      <small className="phrase-round">Round {game.round} · First to {target} · {shared ? "Shared" : "Individual"}</small>
      <div className="phrase-pair phrase-scores">{(["A","B"] as const).map(side=>
        <div key={side} className="phrase-score" data-active={!!play && game.team===side}>
          Team {side} <b>{game.scores[side]}</b>
        </div>)}</div>
      {game.hold?.confirming ? <>
        <h2 tabIndex={-1}>End this game?</h2>
        <p>Ending clears both scores and returns to setup.</p>
        <button className="phrase-main" onClick={()=>act("cancel")}>Cancel</button>
        <button onClick={()=>setGame(undefined)}>End and clear scores</button>
      </> : game.hold ? <>
        <h2 tabIndex={-1}>Game paused</h2>
        <p>Team {game.team} · {game.seconds}s remaining</p>
        {game.stage==="clue" && <small>Resume when only the clue-giver can see the phone.</small>}
        <button className="phrase-main" onClick={()=>act("resume")}>Resume</button>
        <button onClick={()=>act("end")}>End game</button>
      </> : play ? <>
        <div className="phrase-clock" data-urgent={running && game.seconds<=5}>
          <time>{game.seconds}s</time>
          <progress aria-label="Seconds left" max={seconds} value={game.seconds}/>
        </div>
        {game.stage==="handoff" ? <>
          <h2 tabIndex={-1}>Pass to Team {game.team}</h2>
          <p>{running ? "Clock running! Only the next clue-giver should look." : "Only the clue-giver should look. Reveal to start the clock."}</p>
          <button className="phrase-main" onClick={()=>act("reveal")}>{running ? "Reveal subject" : "Reveal and start"}</button>
        </> : covered ? <>
          <h2 tabIndex={-1}>Subject hidden</h2>
          <p>Team {game.team}’s clock is still running.</p>
          <button className="phrase-main" onClick={()=>act("tick")}>Show subject</button>
        </> : <>
          <h2 tabIndex={-1}>Team {game.team} · Give clues</h2>
          <strong className="phrase-card" aria-live="off">{game.deck[game.index]}</strong>
          <div className="phrase-pair">
            <button onClick={()=>act("skip")}>Skip</button>
            <button className="phrase-main" onClick={()=>act("correct")}>Correct</button>
          </div>
        </>}
        <div className="phrase-pair phrase-controls">
          <button onClick={()=>act("pause")}>Pause</button>
          <button onClick={()=>act("end")}>End game</button>
        </div>
      </> : <>
        <div role="status">
          <h2 tabIndex={-1}>Team {opponent(game.team)} {game.stage==="won" ? "wins!" : "scores!"}</h2>
          <p>Time ran out on Team {game.team}.</p>
        </div>
        {game.stage==="won" ? <button className="phrase-main" onClick={start}>Play again</button> :
          <button className="phrase-main" onClick={()=>act("next")}>Next round</button>}
        <button onClick={()=>game.stage==="won" ? setGame(undefined) : act("end")}>{game.stage==="won" ? "Change settings" : "End game"}</button>
      </>}
    </>}
  </section>;
}
