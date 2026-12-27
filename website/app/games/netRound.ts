export const varieties = ["orange stripes", "purple spots", "yellow diamond"] as const;
export type Fish = typeof varieties[number];
export type Mode = "Match" | "Count";

export interface NetRound {
  mode: Mode;
  school: Fish[];
  target: number;
  pattern?: Fish;
  caught: number[];
  missed?: number;
  hint?: number;
  hauled: boolean;
}

function sample<T>(choices: readonly T[]) {
  return choices[Math.floor(Math.random() * choices.length)]!;
}

export function cast(mode: Mode, previous?: NetRound, earlier?: NetRound): NetRound {
  const pattern = mode === "Match" ? sample(varieties.filter(f => f !== previous?.pattern && f !== earlier?.pattern)) : undefined;
  const target = pattern ? 3 : sample([2, 3, 4, 5].filter(n => n !== previous?.target && n !== earlier?.target));
  const school = [...varieties, ...varieties];
  if (pattern) school[school.findIndex(f => f !== pattern)] = pattern;
  for (let i = school.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [school[i], school[j]] = [school[j]!, school[i]!];
  }
  if (previous && school.every((f, i) => previous.school[i] === f)) school.push(school.shift()!);
  return { mode, pattern, target, school, caught: [], hauled: false };
}

export function full(round: NetRound) {
  return round.caught.length === round.target;
}

export function nextFish(round: NetRound) {
  if (full(round)) return undefined;
  return round.school.findIndex((fish, i) =>
    !round.caught.includes(i) && (!round.pattern || fish === round.pattern));
}

export function catchFish(round: NetRound, index: number): NetRound {
  const fish = round.school[index];
  if (!fish || full(round) || round.caught.includes(index)) return round;
  if (round.pattern && fish !== round.pattern) return { ...round, missed: index };
  return { ...round, missed: undefined, hint: undefined, caught: [...round.caught, index] };
}

export function haul(round: NetRound): NetRound {
  return full(round) && !round.hauled ? { ...round, hauled: true } : round;
}
