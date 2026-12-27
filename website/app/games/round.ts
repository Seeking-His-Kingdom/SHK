import type { Role, SpecialRole } from "./deal";

export type Player = { seat: number; role: Role };

export function winner(active: Player[]) {
  const opponents = active.filter(p => p.role === "Pharisee").length;
  if (opponents === 0) return "Disciples";
  if (2 * opponents >= active.length) return "Pharisees";
  return null;
}

export function nightTargets(active: Player[]) {
  return active.filter(p => p.role !== "Pharisee").map(p => p.seat);
}

export function otherSeats(active: Player[], role: SpecialRole) {
  const actor = active.find(p => p.role === role);
  return actor ? active.filter(p => p !== actor).map(p => p.seat) : [];
}

export function investigate(active: Player[], seat: number) {
  if (!otherSeats(active, "Peter").includes(seat)) throw new Error("Invalid investigation");
  return active.some(p => p.seat === seat && p.role === "Pharisee");
}

// Resolve only after every player who started the night has had their turn.
export function nightElimination(active: Player[], target: number, protectedSeat?: number) {
  if (!nightTargets(active).includes(target)) throw new Error("Invalid attack");
  if (protectedSeat !== undefined && !otherSeats(active, "John").includes(protectedSeat)) {
    throw new Error("Invalid protection");
  }
  return protectedSeat === target ? null : target;
}

export function removeSeat(active: Player[], seat: number) {
  if (!active.some(p => p.seat === seat)) throw new Error("Inactive seat");
  return active.filter(p => p.seat !== seat);
}

export function ballot(voters: number[], candidates: number[]) {
  if (new Set(voters).size !== voters.length || candidates.length < 2 ||
      new Set(candidates).size !== candidates.length || candidates.some(n => !voters.includes(n))) {
    throw new Error("Invalid ballot");
  }
  return { voters, candidates, cast: 0, counts: new Map(candidates.map(n => [n, 0])) };
}

export type Ballot = ReturnType<typeof ballot>;

// Advance in seat order. Only aggregate totals survive a private handoff.
export function castVote(box: Ballot, choice: number) {
  const voter = box.voters[box.cast];
  const total = box.counts.get(choice);
  if (voter === undefined || voter === choice || total === undefined) throw new Error("Invalid vote");
  return { ...box, cast: box.cast + 1, counts: new Map(box.counts).set(choice, total + 1) };
}

export function result(box: Ballot, runoff: boolean) {
  if (box.cast !== box.voters.length) throw new Error("Incomplete ballot");
  const high = Math.max(...box.counts.values());
  const leaders = box.candidates.filter(n => box.counts.get(n) === high);
  return {
    eliminated: leaders.length === 1 ? leaders[0]! : null,
    runoff: leaders.length > 1 && !runoff ? leaders : null,
    leaders,
  };
}

export function eliminationLine(player: Player, reveal: boolean) {
  return "Seat " + player.seat + " is out." + (reveal ? " Their role was " + player.role + "." : "");
}
