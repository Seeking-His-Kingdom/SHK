import { useRef, useState } from "react";
import { books } from "./bookOrder";
import { catalog, score, subjects, totals, turn, type Entry } from "./twenty";
import { useCover } from "./useCover";
import "./twenty.css";

const categories = [...Object.keys(subjects), "Bible books"];
const methods = ["Own subject", "Browse", "Random draw"] as const;
type Method = typeof methods[number];
type Stage = "exit" | "setup" | "pass" | "choose" | "counter" | "review" | "result" | "finish";
const label = (entry: Entry) => entry.category === "Bible books" ? "Book of " + entry.name : entry.name;

export function TwentyQuestions() {
  const [teams, setTeams] = useState(true);
  const [players, setPlayers] = useState(2);
  const [allowed, setAllowed] = useState<string[]>(categories);
  const allSelected = allowed.length === categories.length;
  const [rule, setRule] = useState<Method | "Free choice">("Free choice");
  const [stage, setStage] = useState<Stage>("setup");
  const [method, setMethod] = useState<Method>();
  const [secret, setSecret] = useState("");
  const [custom, setCustom] = useState("");
  const [covered, setCovered] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  const [number, setNumber] = useState(1);
  const [solved, setSolved] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const entries = catalog(allowed, books);
  const rounds = teams ? players*2 : players;
  const {answerer, guessing} = turn(teams, scores.length);
  const points = score(number, solved);
  const final = stage === "finish";
  const recorded = stage === "result" ? [...scores,points] : scores;
  const {a,b,result} = totals(recorded);
  const last = recorded.length === rounds;

  useCover(panel, () => {
    if (stage === "choose") setCovered(true);
  });

  function go(next: Stage) {
    setCovered(false);
    setStage(next);
    requestAnimationFrame(() => panel.current?.querySelector("h2")?.focus());
  }
  function reset(next: Stage, history: number[] = []) {
    setScores(history);
    setSecret("");
    setCustom("");
    setMethod(undefined);
    setNumber(1);
    setSolved(false);
    go(next);
  }
  function pick(value: Method) {
    setMethod(value);
    if (value === "Random draw") setSecret(label(entries[Math.floor(Math.random()*entries.length)]!));
    go("choose");
  }
  function review(correct: boolean) {
    setSolved(correct);
    go("review");
  }
  const subtitle = <small>Round {scores.length+1} of {rounds}</small>;
  const board = <div className="twenty-board">{teams ?
    <><span>Team A <b>{a}</b></span><span>Team B <b>{b}</b></span></> :
    <span>Group total <b>{a+b}</b></span>}</div>;

  return <section className="twenty" ref={panel}>
    {stage === "setup" ? <>
      <h2 tabIndex={-1}>Set up your game</h2>
      <div className="twenty-pair">
        <button aria-pressed={teams} onClick={() => setTeams(true)}>Two teams</button>
        <button aria-pressed={!teams} onClick={() => { setTeams(false); setPlayers(Math.max(2,players)); }}>One group</button>
      </div>
      <label>{teams ? "Players per team" : "Players"}
        <select value={players} onChange={e => setPlayers(Number(e.target.value))}>
          {Array.from({length:12},(_,i)=>i+1).filter(n => teams || n>1).map(n=><option key={n}>{n}</option>)}
        </select>
      </label>
      <label>Subject selection
        <select value={rule} onChange={e => setRule(e.target.value as typeof rule)}>
          {["Free choice", ...methods].map(m=><option key={m}>{m}</option>)}
        </select>
      </label>
      <fieldset><legend>Allowed categories</legend>
        <button type="button" className="twenty-all" aria-pressed={allSelected}
          onClick={() => setAllowed(allSelected ? [] : categories)}>
          All categories <span aria-hidden="true">{allSelected ? "✓" : "+"}</span>
        </button>
        <div className="twenty-pair">
        {categories.map(c=><label key={c}><input type="checkbox" checked={allowed.includes(c)}
          onChange={e => setAllowed(e.target.checked ? [...allowed,c] : allowed.filter(n=>n!==c))} />{c}</label>)}
      </div></fieldset>
      <p>{!allowed.length ? "Choose at least one category." :
        rounds+" rounds · "+(teams ? "Lowest guessing total wins." : "Everyone guesses together.")}</p>
      <button className="twenty-primary" disabled={!allowed.length} onClick={()=>reset("pass")}>Start game</button>
    </> : covered ? <>
      <h2 tabIndex={-1}>Screen covered</h2>
      <p>Only {answerer} should look.</p>
      <button className="twenty-primary" onClick={()=>go(stage)}>Resume privately</button>
    </> : stage === "pass" ? <>
      {subtitle}<h2 tabIndex={-1}>Pass to {answerer}</h2>
      <p>{guessing} guesses. Everyone else, look away.</p>
      <p>Allowed · {allowed.join(", ")}</p>
      <button className="twenty-primary" onClick={()=>rule === "Free choice" ? go("choose") : pick(rule)}>
        {rule === "Random draw" ? "Draw privately · No reroll" : "I’m ready"}</button>
    </> : stage === "choose" ? <>
      <small>Private · {answerer}</small>
      <h2 tabIndex={-1}>{method ? "Your subject" : "How will you choose?"}</h2>
      {!method && methods.map(m=><button key={m} onClick={()=>pick(m)}>{m}{m==="Random draw" && " · No reroll"}</button>)}
      {method === "Own subject" && <>
        <p>Think of a subject in {allowed.join(", ")}. You can keep it in mind or enter it here.</p>
        <input aria-label="Your subject" placeholder="Optional subject" value={custom} autoComplete="off"
          maxLength={80} onChange={e=>setCustom(e.target.value)} />
        <button className="twenty-primary" onClick={()=>{setSecret(custom.trim());go("counter");}}>Hide and start</button>
      </>}
      {method === "Browse" && <div className="twenty-list">
        {entries.map(item=><button key={item.category+item.name} aria-pressed={secret===label(item)}
          onClick={()=>setSecret(label(item))}>{label(item)}</button>)}
      </div>}
      {method === "Random draw" && <strong className="twenty-secret">{secret}</strong>}
      {(method==="Random draw" || method==="Browse") && <button className="twenty-primary" disabled={!secret}
        onClick={()=>go("counter")}>Hide and start</button>}
      {rule==="Free choice" && method && method!=="Random draw" &&
        <button onClick={()=>{setSecret("");setMethod(undefined);}}>Change method</button>}
    </> : stage === "counter" ? <>
      {subtitle}
      <h2 tabIndex={-1}>{guessing} guesses</h2>
      <label className="twenty-count">Question
        <select value={number} onChange={e=>setNumber(Number(e.target.value))}>
          {Array.from({length:20},(_,i)=><option key={i}>{i+1}</option>)}
        </select> of 20
      </label>
      <progress value={number} max={20} aria-label="Current question" />
      <p>Ask aloud. Every guess counts as a question.</p>
      <button className="twenty-primary" onClick={()=>number===20 ? review(false) : setNumber(number+1)}>
        {number===20 ? "Not solved" : "Count question"}</button>
      <button onClick={()=>review(true)}>Correct guess</button>
      <button disabled={number===1} onClick={()=>setNumber(number-1)}>Undo last question</button>
      <button onClick={()=>go("exit")}>End game</button>
    </> : stage === "exit" ? <>
      <h2 tabIndex={-1}>End this game and clear scores?</h2>
      <button className="twenty-primary" onClick={()=>go("counter")}>Keep playing</button>
      <button onClick={()=>reset("setup")}>Clear game</button>
    </> : stage === "review" ? <>
      <h2 tabIndex={-1}>{solved ? "Correct on question "+number+"?" : "Out of questions?"}</h2>
      <p>{guessing} scores {points}.</p>
      <button className="twenty-primary" onClick={()=>go("result")}>Confirm and reveal</button>
      <button onClick={()=>go("counter")}>Back to counter</button>
    </> : stage === "result" ? <>
      {subtitle}
      <h2 tabIndex={-1}>{solved ? "Guessed in "+number+"!" : "Not solved"}</h2>
      <strong className="twenty-secret">{secret || "Answerer, share your subject."}</strong>
      <p>{guessing} scores {points}.</p>
      {board}
      <button className="twenty-primary" onClick={()=>reset(last ? "finish" : "pass",recorded)}>
        {last ? "See results" : "Next round"}</button>
    </> : final && <>
      <h2 tabIndex={-1}>{teams ? result : "Game complete!"}</h2>
      {board}
      <ol>{scores.map((n,i)=><li key={i}>{turn(teams,i).guessing} · {n}</li>)}</ol>
      <button className="twenty-primary" onClick={()=>reset("pass")}>Play again</button>
      <button onClick={()=>reset("setup")}>Change settings</button>
    </>}
  </section>;
}
