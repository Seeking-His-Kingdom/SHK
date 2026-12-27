import { useId, useRef, useState } from "react";
import { NavigationIcon } from "../shared/NavigationIcon";
import { ballot, castVote, result, type Ballot } from "./round";
import { Next, Script, Seats, Step } from "./RoundControls";
import { useCover } from "./useCover";

function toggleSeat(seats: number[], seat: number) {
  return seats.includes(seat) ? seats.filter(n => n !== seat) : [...seats, seat];
}

function PublicResult({ candidates, runoff, finish, breakTie, record, back }: {
  candidates: number[];
  runoff: boolean;
  finish: (seat: number | null) => void;
  breakTie: (seats: number[]) => void;
  record: () => void;
  back: () => void;
}) {
  const [tie, setTie] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const seat = selected[0];

  return (
    <Step title="Public vote">
      <Script say="Let’s vote out loud. Each active player gets one vote. You can’t vote for yourself."
        note="Run the vote in person, then select the seat voted out. To let the phone count, choose “Record each vote instead.”" />
      {tie && runoff ? (
        <>
          <p>A second tie means nobody goes out.</p>
          <Next onClick={() => finish(null)}>Confirm no elimination</Next>
        </>
      ) : (
        <>
          <p>{tie ? "Select everyone tied for the most votes." : "Who was voted out?"}</p>
          <Seats seats={candidates} selected={selected}
            select={n => setSelected(tie ? toggleSeat(selected, n) : [n])} />
          {tie ? (
            <Next disabled={selected.length < 2} onClick={() => breakTie(selected)}>Set up runoff</Next>
          ) : (
            <Next disabled={!seat} onClick={() => { if (seat) finish(seat); }}>
              {seat ? "Confirm seat " + seat + " is out" : "Confirm elimination"}
            </Next>
          )}
        </>
      )}
      <label className="round__check">
        <input type="checkbox" checked={tie} onChange={e => {
          setTie(e.target.checked);
          setSelected([]);
        }} />
        {runoff ? "The runoff tied again" : "Tie for most votes"}
      </label>
      <button type="button" onClick={record}>Record each vote instead</button>
      <button type="button" onClick={back}>Back to voting options</button>
    </Step>
  );
}

function PublicVote({ box, finish, back, manual }: {
  manual: () => void;
  box: Ballot; finish: (complete: Ballot) => void; back: () => void;
}) {
  const [choices, setChoices] = useState<Record<number, number>>({});
  const complete = box.voters.every(n => choices[n]);
  return (
    <Step title="Record each vote">
      <Script say="I’ll call each active seat in order. Say who you vote out. You can’t vote for yourself."
        note="Record each answer beside the voter’s seat. Read them back and correct any mistakes before counting." />
      <button type="button" onClick={manual}>Enter just the result</button>
      <div className="round__votes">
        {box.voters.map(n => (
          <label key={n}>Seat {n}
            <select value={choices[n] ?? ""} aria-label={"Vote from seat " + n}
              onChange={e => setChoices({ ...choices, [n]: Number(e.target.value) })}>
              <option value="">Choose</option>
              {box.candidates.filter(c => c !== n).map(c => <option key={c} value={c}>Seat {c}</option>)}
            </select>
          </label>
        ))}
      </div>
      <Next disabled={!complete} onClick={() => finish(box.voters.reduce((b, n) => castVote(b, choices[n]!), box))}>
        Count votes
      </Next>
      <button type="button" onClick={back}>Back to voting options</button>
    </Step>
  );
}

function NomineeHelp() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const title = useId();

  return (
    <>
      <button ref={trigger} type="button" className="round__help" aria-label="How nominee voting works"
        aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <NavigationIcon name="question" />
      </button>
      <dialog className="round__explanation" ref={dialog} aria-labelledby={title}
        onClose={() => trigger.current?.focus()}>
        <h3 id={title}>Who can be voted out?</h3>
        <p>Leave this unchecked to let each active player vote for any other active player.</p>
        <p>If the group has agreed on nominees, check the box and select at least two seats. Only those seats appear on the ballot.</p>
        <p>For example, if you select seats 2 and 5, everyone still votes. Seat 2 can only vote for 5, and seat 5 can only vote for 2. Everyone else chooses between them.</p>
        <button type="button" onClick={() => dialog.current?.close()}>Close</button>
      </dialog>
    </>
  );
}

function SecretSetup({ voters, runoff, start, back }: {
  voters: number[]; runoff: number[] | null; start: (candidates: number[]) => void; back: () => void;
}) {
  const [nominees, setNominees] = useState<number[] | null>(null);
  const candidates = runoff ?? nominees ?? voters;

  return (
    <Step title="Secret vote">
      <Script say="We’ll pass the phone in seat order. Open your ballot privately, choose one other player and tap Submit and hide. Pass the phone to the seat shown."
        note="Start the handoff, then look away. Take the phone back when the screen asks for the host." />
      {runoff ? <p>Runoff seats · {runoff.join(", ")}</p> : (
        <div className="round__optional">
          <label className="round__check">
            <input type="checkbox" checked={nominees !== null}
              onChange={e => setNominees(e.target.checked ? [] : null)} />
            Nominees only (optional)
          </label>
          <NomineeHelp />
        </div>
      )}
      {nominees && !runoff && (
        <>
          <p>Select at least two seats that can be voted out.</p>
          <Seats seats={voters} selected={nominees} select={n => setNominees(toggleSeat(nominees, n))} />
        </>
      )}
      <Next disabled={candidates.length < 2} onClick={() => start(candidates)}>Start secret ballot</Next>
      <button type="button" onClick={back}>Back to voting options</button>
    </Step>
  );
}

function PrivateVote({ box, finish }: {
  box: Ballot; finish: (complete: Ballot) => void;
}) {
  const [current, setCurrent] = useState(box);
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<number>();
  const area = useRef<HTMLDivElement>(null);
  const voter = current.voters[current.cast];

  function cover() {
    setChoice(undefined);
    setOpen(false);
  }
  useCover(area, cover);

  if (voter === undefined) {
    return (
      <Step title="Return to host">
        <p>Voting complete. Hand the phone back to the host.</p>
        <Next onClick={() => finish(current)}>I’m the host · Show totals</Next>
      </Step>
    );
  }

  return (
    <div ref={area} className="round__ballot">
      {open ? (
        <Step title={"Seat " + voter + " · Secret vote"}>
          <p>Choose one other seat to vote out. You can change your choice before submitting.</p>
          <Seats seats={current.candidates.filter(n => n !== voter)}
            selected={choice ? [choice] : []} select={setChoice} />
          <Next disabled={!choice} onClick={() => {
            if (!choice) return;
            setCurrent(castVote(current, choice));
            cover();
          }}>Submit and hide</Next>
          <button type="button" onClick={cover}>Hide without voting</button>
        </Step>
      ) : (
        <Step title={"Pass to seat " + voter}>
          <p>Ballot {current.cast + 1} of {current.voters.length}</p>
          <Next onClick={() => setOpen(true)}>Open my ballot</Next>
        </Step>
      )}
    </div>
  );
}

type Mode = "manual" | "options" | "public" | "secretSetup" | "secret" | "totals";

export function Voting({ voters, finish }: { voters: number[]; finish: (seat: number | null) => void }) {
  const [mode, setMode] = useState<Mode>("options");
  const [runoff, setRunoff] = useState<number[] | null>(null);
  const [box, setBox] = useState(() => ballot(voters, voters));
  const candidates = runoff ?? voters;

  function start(method: "secret" | "public", seats: number[]) {
    setBox(ballot(voters, seats));
    setMode(method);
  }

  function count(complete: Ballot) {
    setBox(complete);
    setMode("totals");
  }

  function breakTie(seats: number[]) {
    setRunoff(seats);
    setMode("options");
  }

  const back = () => setMode("options");
  if (mode === "manual") {
    return <PublicResult candidates={candidates} runoff={runoff !== null} finish={finish}
      breakTie={breakTie} record={() => start("public", candidates)} back={back} />;
  }
  if (mode === "public") {
    return <PublicVote box={box} finish={count} back={back} manual={() => setMode("manual")} />;
  }
  if (mode === "secretSetup") {
    return <SecretSetup voters={voters} runoff={runoff} start={seats => start("secret", seats)} back={back} />;
  }
  if (mode === "secret") {
    return <PrivateVote box={box} finish={count} />;
  }

  if (mode === "totals") {
    const outcome = result(box, runoff !== null);
    const tied = new Intl.ListFormat("en").format(outcome.leaders.map(String));
    return (
      <Step title={runoff ? "Runoff totals" : "Vote totals"}>
        <Script say={outcome.eliminated ? "Seat " + outcome.eliminated + " received the most votes."
          : outcome.runoff ? "Seats " + tied + " are tied. Everyone still in the game will vote again, but only for these seats."
          : "The runoff is tied. Nobody goes out today."}
          note="Read the totals if the group wants them. Individual secret votes are never shown." />
        <ul className="round__totals">
          {Array.from(box.counts, ([n, total]) => (
            <li key={n}>Seat {n} <strong>{total} {total === 1 ? "vote" : "votes"}</strong></li>
          ))}
        </ul>
        {outcome.runoff
          ? <Next onClick={() => breakTie(outcome.leaders)}>Set up runoff</Next>
          : <Next onClick={() => finish(outcome.eliminated)}>
              {outcome.eliminated ? "Confirm elimination" : "Continue without elimination"}
            </Next>}
      </Step>
    );
  }

  return (
    <Step title={runoff ? "Runoff" : "Voting options"}>
      <Script say={runoff ? "Everyone still in the game votes again. Only the tied seats can go out. A second tie means no one goes out."
        : "Each active player gets one vote. Choose someone else. The seat with the most votes goes out. A tie gets one runoff."}
        note={runoff ? "You can switch voting methods for the runoff." : "Choose a public vote to vote out loud or a secret vote to pass the phone."} />
      {runoff && <p>Runoff seats · {runoff.join(", ")}</p>}
      <Next onClick={() => setMode("manual")}>Public vote</Next>
      <button type="button" onClick={() => setMode("secretSetup")}>Perform secret vote</button>
    </Step>
  );
}
