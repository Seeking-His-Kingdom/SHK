import { animalSets, type AnimalSet } from "./animalSets.ts";
import { band, type Pad } from "./instruments.ts";
import { stories, type Item } from "./satchelRound.ts";
import type { Child } from "./wardrobe.ts";

export const sizes = [6, 12, 20] as const;
export type Size = typeof sizes[number];
export type Players = 1 | 2;
type Player = 0 | 1;
type Original =
  | { kind: "animal"; name: AnimalSet[keyof AnimalSet] }
  | { kind: "instrument"; name: Pad }
  | { kind: "portrait"; name: Child }
  | { kind: "object"; name: Item };

// A crown occurs in two stories. Dove and harp already have their own pictures.
const objects = new Set(Object.values(stories).flatMap(story => story.clues.map(([item]) => item)));
const pictures: Original[] = [
  ...animalSets.flatMap(set => Object.values(set).map(name => ({ kind: "animal" as const, name }))),
  ...band.map(name => ({ kind: "instrument" as const, name })),
  { kind: "portrait", name: "Girl" }, { kind: "portrait", name: "Boy" },
  ...[...objects].filter(name => name !== "Dove" && name !== "Harp")
    .map(name => ({ kind: "object" as const, name })),
];

// Only the original animals and portraits have player icons. The card
// catalog can grow independently, including objects and illustrations.
export const characters = pictures.filter(p => p.kind === "animal" || p.kind === "portrait").map(p => p.name);
export type Character = typeof characters[number];
export type PlayerIcons = readonly [Character, Character];

type Face = { id: string; name: string; family: string };
export type MemoryPreview = { faces: (Face & { image: string })[] };
export type Picture = Face & (Original | { kind: "illustration"; image: string });

export function memoryCatalog(preview?: MemoryPreview) {
  const groups = new Map<string, Picture[]>();
  function add(card: Picture) {
    const group = groups.get(card.family);
    if (group) group.push(card);
    else groups.set(card.family, [card]);
  }
  for (const card of pictures) {
    // Keep the two woven baskets off the same board.
    const family = card.name === "Basket" ? "object-hanging-basket" : card.name;
    add({ ...card, id: card.name, family });
  }
  for (const face of preview?.faces ?? []) add({ ...face, kind: "illustration" });
  return [...groups.values()];
}

const originals = memoryCatalog();

export type Board = {
  deck: readonly Picture[];
  players: Players;
  starter: Player;
  turn: Player;
  scores: [number, number];
  found: readonly string[];
  open: readonly number[];
};

function shuffle<T>(cards: T[], random: () => number) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j]!, cards[i]!];
  }
  return cards;
}

export function deal(size: Size, players: Players, previous?: Board, random = Math.random, catalog = originals): Board {
  const starter = players === 2 && previous?.players === 2 && previous.starter === 0 ? 1 : 0;
  // Draw families first so a six-scene story gets the same chance as a single object.
  const last = new Set(previous?.deck.map(card => card.family));
  const choices = catalog.filter(group => !last.has(group[0]!.family));
  const pairs = shuffle(choices, random).slice(0, size / 2)
    .map(group => group[Math.floor(random() * group.length)]!);
  return { players, starter, turn: starter, scores: [0, 0], found: [], open: [],
    deck: shuffle([...pairs, ...pairs], random) };
}

function endTurn(board: Board): Board {
  return { ...board, open: [], turn: board.players === 2 && board.turn === 0 ? 1 : 0 };
}

export function flip(board: Board, index: number): Board {
  const { deck, open, found, scores, turn } = board;
  const card = deck[index];
  if (!card || found.includes(card.id) || open.includes(index) || open.length === 2) return board;
  if (open.length === 0) return { ...board, open: [index] };
  if (deck[open[0]!]!.id !== card.id) return { ...board, open: [...open, index] };
  const next: Board["scores"] = [...scores];
  next[turn]++;
  return endTurn({ ...board, found: [...found, card.id], scores: next });
}

export function coverMiss(board: Board): Board {
  return board.open.length === 2 ? endTurn(board) : board;
}

export function outcome(board: Board, icons?: PlayerIcons) {
  if (board.found.length * 2 !== board.deck.length) return;
  if (board.players === 1) return "You found every pair!";
  const [one, two] = board.scores;
  if (one === two) return "It’s a tie!";
  const winner = one > two ? 0 : 1;
  return (icons?.[winner] ?? "Player " + (winner + 1)) + " wins!";
}
