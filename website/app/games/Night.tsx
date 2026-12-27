import { useRef, useState } from "react";
import type { Role } from "./deal";
import { investigate, nightElimination, nightTargets, otherSeats, type Player } from "./round";
import { Next, Script, Seats, Step } from "./RoundControls";
import { useCover } from "./useCover";

type Action = "Pharisees" | "John" | "Peter";

export function Night({ active, roles, finish }: {
  active: Player[]; roles: readonly Role[]; finish: (seat: number | null) => void;
}) {
  // Use the original deal for the spoken sequence. Skipping a call could
  // tell the room which role was eliminated on a previous day.
  const [turn, setTurn] = useState<Action>("Pharisees");
  const [attack, setAttack] = useState<number>();
  const [protection, setProtection] = useState<number>();
  const [choice, setChoice] = useState<number>();
  const [signal, setSignal] = useState<number>();
  const [closing, setClosing] = useState(false);
  const [covered, setCovered] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  useCover(area, () => setCovered(true));

  const next: Action | null = turn === "Pharisees" && roles.includes("John") ? "John"
    : turn !== "Peter" && roles.includes("Peter") ? "Peter" : null;

  function advance() {
    if (next) {
      setTurn(next);
      setClosing(false);
      setChoice(undefined);
    } else if (attack !== undefined) {
      finish(nightElimination(active, attack, protection));
    }
  }

  function confirm() {
    if (choice === undefined) return;
    if (turn === "Peter") {
      setSignal(choice);
      return;
    }
    if (turn === "Pharisees") setAttack(choice);
    else setProtection(choice);
    setClosing(true);
  }

  function prompt() {
    if (covered) {
      return (
        <Step title="Host only">
          <Next onClick={() => setCovered(false)}>Resume night</Next>
        </Step>
      );
    }

    if (closing) {
      return (
        <Step title="Eyes closed">
          <Script say={turn + ", hands down. Close your eyes."}
            note="Check that everyone’s eyes are closed before you continue." />
          <Next onClick={advance}>{next ? "Call " + next : "Go to morning"}</Next>
        </Step>
      );
    }

    if (signal !== undefined) {
      const found = investigate(active, signal);
      return (
        <Step title="Signal Peter">
          <div className="round__signal">
            <span className="deal__label">Host only · Do not read aloud</span>
            <strong>Seat {signal} · {found ? "Pharisee" : "Disciple"}</strong>
            <p>{found ? "Give Peter a thumbs up." : "Give Peter a thumbs down."}</p>
          </div>
          <p>Wait for Peter to nod. Keep your screen facing you.</p>
          <Next onClick={() => setClosing(true)}>Signal given</Next>
        </Step>
      );
    }

    const opponents = active.filter(p => p.role === "Pharisee").map(p => p.seat);
    const actor = active.find(p => p.role === turn);
    const targets = turn === "Pharisees" ? nightTargets(active) : otherSeats(active, turn);
    const title = turn === "Pharisees" ? "Night choice" : turn === "John" ? "John · Medic" : "Peter · Investigator";
    const say = turn === "Pharisees"
      ? "Pharisees still in the game, open your eyes. Look for one another. Silently agree on one Disciple, or choose alone if you’re the only one. Point until I nod."
      : turn === "John"
        ? "John, if you’re still in the game, open your eyes. Point to one other active player to protect tonight. You may choose the same person again. Wait for my nod."
        : "Peter, if you’re still in the game, open your eyes. Point to one other active player to investigate. Thumbs up means Pharisee. Thumbs down means Disciple. Nod when you see my signal.";
    const note = turn === "Pharisees"
      ? "Active Pharisee seats: " + opponents.join(", ") + ". Check who woke up. Wait for agreement, nod and select the target. Keep the screen private."
      : !actor
        ? turn + " is out. Read the same line and pause as usual. Keep the role private. No action is taken."
        : turn === "John"
          ? "John is seat " + actor.seat + ". Nod and select the player John points to. Don’t indicate whether the protection worked."
          : "Peter is seat " + actor.seat + ". Select the player Peter points to. The next screen tells you how to signal the answer silently.";

    return (
      <Step title={title}>
        <Script say={say} note={note} />
        {targets.length ? (
          <>
            <Seats seats={targets} selected={choice ? [choice] : []} select={setChoice} />
            <Next disabled={!choice} onClick={confirm}>
              {choice ? "Confirm seat " + choice : "Confirm target"}
            </Next>
          </>
        ) : (
          <Next onClick={() => setClosing(true)}>Continue after pause</Next>
        )}
      </Step>
    );
  }

  return <div ref={area} className="round__ballot">{prompt()}</div>;
}
