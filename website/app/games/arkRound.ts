import { animalSets } from "./animalSets.ts";

export const animals = animalSets.map(set => set.Land);
export const pairsPerTrip = 3;
export type Animal = typeof animals[number];

export type Round = {
  cards: readonly Animal[];
  aboard: readonly Animal[];
  selected?: number;
  mismatch?: readonly [number, number];
  hint?: Animal;
};

function shuffle(deck: Animal[], random: () => number) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return deck;
}

export function deal(previous?: Round, random = Math.random, earlier?: Round): Round {
  // Save the seventh animal a spot on the last trip, alongside a pair from each earlier trip.
  const trio = shuffle(animals.filter(a =>
    !previous?.cards.includes(a) && !earlier?.cards.includes(a)), random).slice(0, pairsPerTrip);
  for (const trip of [earlier, previous]) {
    if (trip && trio.length < pairsPerTrip) trio.push(trip.cards[Math.floor(random() * trip.cards.length)]!);
  }
  return { cards: shuffle([...trio, ...trio], random), aboard: [] };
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
