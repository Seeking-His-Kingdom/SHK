import { animalSets } from "./animalSets.ts";
import type { Creature } from "./homesRound.ts";

export const modes = ["Pick the Picture", "Pick the Name"] as const;
export type Mode = typeof modes[number];
export const questionsPerGame = 7;
const animals = animalSets.flatMap(set => Object.values(set));

export interface Quiz {
  mode: Mode;
  remaining: readonly Creature[];
  number: number;
  animal: Creature;
  choices: readonly Creature[];
  missed?: Creature;
  hint?: boolean;
  correct?: boolean;
}

function shuffle(cards: Creature[], random: () => number) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j]!, cards[i]!];
  }
  return cards;
}

function question(mode: Mode, number: number, pool: readonly Creature[], previous: Creature | undefined, random: () => number): Quiz {
  const deck = pool.length ? [...pool] : shuffle([...animals], random);
  if (deck[0] === previous) deck.push(deck.shift()!);
  const animal = deck.shift()!;
  const choices = [animal];
  for (const other of shuffle(animals.filter(a => a !== animal), random)) {
    // Let children identify an animal without having to compare fish markings.
    if (other.endsWith(" fish") && choices.some(a => a.endsWith(" fish"))) continue;
    choices.push(other);
    if (choices.length === 3) break;
  }
  return { mode, number, animal, remaining: deck, choices: shuffle(choices, random) };
}

export function startQuiz(mode: Mode, previous?: Quiz, random = Math.random) {
  return question(mode, 1, previous?.remaining ?? [], previous?.animal, random);
}

export function guess(quiz: Quiz, choice: Creature): Quiz {
  if (quiz.correct || !quiz.choices.includes(choice)) return quiz;
  return choice === quiz.animal
    ? { ...quiz, correct: true, missed: undefined, hint: false }
    : { ...quiz, missed: choice };
}

export function advance(quiz: Quiz, random = Math.random) {
  if (!quiz.correct || quiz.number === questionsPerGame) return quiz;
  return question(quiz.mode, quiz.number + 1, quiz.remaining, quiz.animal, random);
}
