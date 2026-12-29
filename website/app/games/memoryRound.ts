import { animalSets, type AnimalSet } from "./animalSets.ts";
import { band, type Pad } from "./instruments.ts";
import { stories, type Item } from "./satchelRound.ts";
import type { Child } from "./wardrobe.ts";

export const sizes = [6, 12, 20] as const;
export type Size = typeof sizes[number];
export type Players = 1 | 2;
type Player = 0 | 1;
export type Picture =
  | { kind: "animal"; name: AnimalSet[keyof AnimalSet] }
  | { kind: "instrument"; name: Pad }
  | { kind: "portrait"; name: Child }
  | { kind: "object"; name: Item };

// A crown occurs in two stories. Dove and harp already have their own pictures.
const objects = new Set(Object.values(stories).flatMap(story => story.clues.map(([item]) => item)));
const pictures: Picture[] = [
  ...animalSets.flatMap(set => Object.values(set).map(name => ({ kind: "animal" as const, name }))),
  ...band.map(name => ({ kind: "instrument" as const, name })),
  { kind: "portrait", name: "Girl" }, { kind: "portrait", name: "Boy" },
  ...[...objects].filter(name => name !== "Dove" && name !== "Harp")
    .map(name => ({ kind: "object" as const, name })),
];

export type Board = {
  deck: readonly Picture[];
  players: Players;
  starter: Player;
  turn: Player;
  scores: [number, number];
  found: readonly string[];
  open: readonly number[];
};

function shuffle(cards: Picture[], random: () => number) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j]!, cards[i]!];
  }
  return cards;
}

export function deal(size: Size, players: Players, previous?: Board, random = Math.random): Board {
  const starter = players === 2 && previous?.players === 2 && previous.starter === 0 ? 1 : 0;
  const choices = shuffle([...pictures], random);
  // Prefer new pictures on Play Again, even with a tiny board.
  const last = new Set(previous?.deck.map(card => card.name));
  const pairs = choices.filter(card => !last.has(card.name)).slice(0, size / 2);
  return { players, starter, turn: starter, scores: [0, 0], found: [], open: [],
    deck: shuffle([...pairs, ...pairs], random) };
}

function endTurn(board: Board): Board {
  return { ...board, open: [], turn: board.players === 2 && board.turn === 0 ? 1 : 0 };
}

export function flip(board: Board, index: number): Board {
  const { deck, open, found, scores, turn } = board;
  const card = deck[index];
  if (!card || found.includes(card.name) || open.includes(index) || open.length === 2) return board;
  if (open.length === 0) return { ...board, open: [index] };
  if (deck[open[0]!]!.name !== card.name) return { ...board, open: [...open, index] };
  const next: Board["scores"] = [...scores];
  next[turn]++;
  return endTurn({ ...board, found: [...found, card.name], scores: next });
}

export function coverMiss(board: Board): Board {
  return board.open.length === 2 ? endTurn(board) : board;
}

export function outcome(board: Board) {
  if (board.found.length * 2 !== board.deck.length) return;
  if (board.players === 1) return "You found every pair!";
  const [one, two] = board.scores;
  if (one === two) return "It’s a tie!";
  return one > two ? "Player 1 wins!" : "Player 2 wins!";
}
