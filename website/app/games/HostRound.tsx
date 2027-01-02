import { useGameFinished } from "./useGameSession";
import { useState } from "react";
import type { Role } from "./deal";
import { eliminationLine, removeSeat, winner, type Player } from "./round";
import { Next, Script, Step } from "./RoundControls";
import { Voting } from "./Voting";
import { Night } from "./Night";
import "./round.css";

type Phase = "welcome" | "sleep" | "target" | "morning" | "discussion" | "voting" | "decision" | "end";

export function HostRound({ roles, reveal, reset }: {
  roles: readonly Role[]; reveal: boolean; reset: () => void;
}) {
  const [active, setActive] = useState(() => roles.map((role, index) => ({ seat: index + 1, role })));
  const [phase, setPhase] = useState<Phase>("welcome");
  useGameFinished(phase === "end");
  const [day, setDay] = useState(1);
  const [removed, setRemoved] = useState<Player | null>(null);
  const team = winner(active);
  const specialRules = (roles.includes("John") ? "John is a Disciple who can protect one other player each night. " : "") +
    (roles.includes("Peter") ? "Peter is a Disciple who can learn whether one other player is a Pharisee each night. " : "");
  const seats = active.map(p => p.seat);

  function resolve(seat: number | null, next: "morning" | "decision") {
    setRemoved(active.find(p => p.seat === seat) ?? null);
    if (seat !== null) setActive(removeSeat(active, seat));
    setPhase(next);
  }

  function screen() {
    switch (phase) {
      case "welcome":
        return (
          <Step title="Gather the group">
            <Script say={"Keep your role to yourself. Each night the Pharisees secretly choose one Disciple to put out of the game. " + specialRules + "Each day we discuss and vote. The Disciples win by voting out every Pharisee. The Pharisees win as soon as they equal or outnumber the Disciples. If you’re out, stay silent and stop acting and voting. " +
              (reveal ? "I’ll announce each role when that player goes out." : "Roles stay secret until the game ends.")}
              note="You’re the host. Read only the text in the light box aloud. Check that everyone knows their seat number. Keep the phone facing you except during a secret vote." />
            <Next onClick={() => setPhase("sleep")}>Begin night</Next>
          </Step>
        );
      case "sleep":
        return (
          <Step title="Lights out">
            <Script say="Night has fallen. Everyone close your eyes and stay quiet, even if you’re out. Keep your eyes closed until I call you."
              note="Check that everyone’s eyes are closed. The next screen shows private roles." />
            <Next onClick={() => setPhase("target")}>Everyone’s eyes are closed</Next>
          </Step>
        );
      case "target":
        return <Night active={active} roles={roles} finish={seat => resolve(seat, "morning")} />;
      case "morning":
        return (
          <Step title="Morning">
            <Script say={"Everyone, open your eyes. " + (removed ? eliminationLine(removed, reveal) : "Nobody went out last night.")}
              note={removed ? "Only the remaining players can speak and vote." : "Keep the target and the protection private. Everyone who started the night stays in."} />
            <Next onClick={() => setPhase(team ? "end" : "discussion")}>
              {team ? "Announce winner" : "Start discussion"}
            </Next>
          </Step>
        );
      case "discussion":
        return (
          <Step title="Discussion">
            <Script say="Who do you suspect, and why? Let everyone still playing have a chance to speak. If someone names you, you’ll have a chance to respond."
              note="Give the group a few minutes. If the conversation stalls, ask who they trust and why." />
            <Next onClick={() => setPhase("voting")}>Choose voting method</Next>
          </Step>
        );
      case "voting":
        return <Voting voters={seats} finish={seat => resolve(seat, "decision")} />;
      case "decision":
        return (
          <Step title="End of day">
            <Script say={removed ? eliminationLine(removed, reveal) : "Everyone still playing stays in the game."}
              note={team ? "The game is over. Announce the winning side next." : "Only the active seats listed above will take part in the next round."} />
            <Next onClick={() => {
              if (team) setPhase("end");
              else { setDay(day + 1); setPhase("sleep"); }
            }}>{team ? "Announce winner" : "Next night"}</Next>
          </Step>
        );
      case "end":
        return (
          <Step title={team + " win"}>
            <Script say={team === "Disciples"
              ? "The last Pharisee is out. The Disciples win!"
              : "The Pharisees now equal or outnumber the Disciples. The Pharisees win!"}
              note="Everyone can share their roles now. Play again to set up a fresh deal." />
            <Next onClick={reset}>Play again</Next>
          </Step>
        );
    }
  }

  return (
    <div className="round">
      <div className="round__status">
        <span className="deal__label">Round {day}</span>
        <span>Active seats · {seats.join(", ")}</span>
      </div>
      {screen()}
    </div>
  );
}
