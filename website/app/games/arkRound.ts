export const animals = ["Lion", "Elephant", "Rabbit"] as const;
export type Animal = typeof animals[number];
export type Mode = "Animal Cards" | "Meadow";

export type Round = {
  cards: readonly Animal[];
  aboard: readonly Animal[];
  selected?: number;
  mismatch?: readonly [number, number];
  hint?: Animal;
};

export function deal(previous?: Round, random = Math.random): Round {
  const cards = [...animals, ...animals];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j]!, cards[i]!];
  }
  // Even the same shuffle should give a child a fresh arrangement on replay.
  if (previous && cards.every((a, i) => a === previous.cards[i])) cards.push(cards.shift()!);
  return { cards, aboard: [] };
}

export function chooseAnimal(round: Round, index: number): Round {
  const { cards, aboard, selected } = round;
  const animal = cards[index];
  if (!animal || aboard.includes(animal)) return round;
  if (selected === undefined) {
    return { cards, aboard, selected: index, hint: round.hint === animal ? animal : undefined };
  }
  if (selected === index) return { cards, aboard };
  if (cards[selected] !== animal) return { cards, aboard, mismatch: [selected, index] };
  return { cards, aboard: [...aboard, animal] };
}

export function showPair(round: Round): Round {
  const { cards, aboard, selected } = round;
  const hint = selected === undefined ? cards.find(a => !aboard.includes(a)) : cards[selected];
  return hint ? { cards, aboard, selected, hint } : round;
}
