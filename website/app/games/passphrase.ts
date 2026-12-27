export const clockDurations = [15, 30, 45, 60, 90] as const;
export const defaultClocks = { shared: 30, individual: 15 };

export type Rules = { shared: boolean; seconds: number; target: number };
type Side = "A" | "B";
type Action = "reveal" | "skip" | "correct" | "tick" | "next" | "pause" | "resume" | "end" | "cancel";
export type Match = {
  rules: Rules;
  stage: "handoff" | "clue" | "point" | "won";
  team: Side;
  round: number;
  scores: Record<Side, number>;
  deadline: number | null;
  hold?: { remaining: number | null; confirming: boolean; wasPaused: boolean };
  seconds: number;
  deck: string[];
  index: number;
};

export function startMatch(rules: Rules, deck: string[]): Match {
  if (deck.length < 2) throw new Error("Select at least two subjects");
  return {rules, stage:"handoff", team:"A", round:1, scores:{A:0,B:0},
    deadline:null, seconds:rules.seconds, deck, index:0};
}

export function opponent(team: Side): Side {
  return team === "A" ? "B" : "A";
}

export function advance(game: Match, action: Action, now: number): Match {
  const { team, round, rules, stage, scores, deadline } = game;
  const other = opponent(team);
  const index = (game.index+1) % game.deck.length;
  // Check the actual deadline on every tap, even when a background tab delayed the timer.
  if (deadline !== null && now >= deadline) {
    const points = scores[other]+1;
    return { ...game, deadline:null, seconds:0, scores:{...scores,[other]:points},
      stage:points >= rules.target ? "won" : "point" };
  }
  if (game.hold) {
    const {remaining, confirming, wasPaused} = game.hold;
    if (!confirming && action === "end") {
      return {...game, hold:{remaining, confirming:true, wasPaused:true}};
    }
    if (confirming && action === "cancel" && wasPaused) {
      return {...game, hold:{remaining, confirming:false, wasPaused:false}};
    }
    if (action !== (confirming ? "cancel" : "resume")) return game;
    return {...game, hold:undefined, deadline:remaining === null ? null : now+remaining};
  }
  if (stage !== "won" && (action === "end" || (action === "pause" && stage !== "point"))) {
    const remaining = deadline === null ? null : deadline-now;
    return {...game, deadline:null, seconds:remaining === null ? game.seconds : Math.ceil(remaining/1000),
      hold:{remaining, confirming:action === "end", wasPaused:false}};
  }
  if (stage === "point" && action === "next") {
    return {...game, stage:"handoff", team:round%2 ? "B" : "A",
      round:round+1, index, seconds:rules.seconds};
  }
  const seconds = deadline === null ? rules.seconds : Math.ceil((deadline-now)/1000);
  if (stage === "handoff" && action === "reveal") {
    return {...game, stage:"clue", deadline:deadline ?? now+rules.seconds*1000, seconds};
  }
  if (stage === "clue" && action === "correct") {
    return {...game, stage:"handoff", team:other, index,
      seconds:rules.shared ? seconds : rules.seconds, deadline:rules.shared ? deadline : null};
  }
  if (stage === "clue" && action === "skip") return {...game, index, seconds};
  if (action === "tick" && deadline !== null && seconds !== game.seconds) return {...game, seconds};
  return game;
}
