export const instruments = ["Drum", "Bell", "Shakers"] as const;
export type Instrument = typeof instruments[number];

export interface JoyRound {
  pattern: readonly Instrument[];
  matched: number;
  showing: number | null;
  hint: boolean;
  missed?: Instrument;
}

// Separate repeated sounds with a different instrument so every cue is distinct.
const patterns = instruments.flatMap(first => instruments.filter(second => second !== first)
  .flatMap(second => instruments.filter(last => last !== second).map(last => [first, second, last])));

export function newPattern(previous?: JoyRound, earlier?: JoyRound, random = Math.random): JoyRound {
  // The first visit demonstrates left to right, including during hydration.
  const choices = patterns.filter(p => p.join() !== previous?.pattern.join() && p.join() !== earlier?.pattern.join());
  const pattern = previous ? choices[Math.floor(random() * choices.length)]! : instruments;
  return { pattern, matched: 0, showing: 0, hint: false };
}

export function advanceCue(round: JoyRound): JoyRound {
  if (round.showing === null) return round;
  const next = round.showing + 1;
  return { ...round, showing: next < round.pattern.length ? next : null };
}

export function repeatExample(round: JoyRound): JoyRound {
  if (round.matched === round.pattern.length || round.showing !== null) return round;
  return { ...round, showing: 0, missed: undefined, hint: false };
}

export function tapInstrument(round: JoyRound, instrument: Instrument): JoyRound {
  if (round.showing !== null || round.matched === round.pattern.length) return round;
  if (instrument !== round.pattern[round.matched]) {
    return { ...round, missed: instrument, hint: round.hint || !!round.missed };
  }
  return { ...round, matched: round.matched + 1, missed: undefined, hint: false };
}
