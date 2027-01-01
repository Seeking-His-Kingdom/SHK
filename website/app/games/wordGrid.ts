import { alphabet } from "./hangman.ts";
import { shuffle } from "./bookOrder.ts";

const straight = [[1, 0], [0, 1]] as const;
const diagonal = [...straight, [1, 1], [-1, 1]] as const;
export const boards = [
  { title: "Easy", size: 8, count: 5, hint: "Across and down", directions: straight },
  { title: "Medium", size: 10, count: 7, hint: "Adds diagonals", directions: diagonal },
  { title: "Hard", size: 12, count: 9, hint: "Adds backward words", directions: [...diagonal, [-1, 0], [0, -1], [-1, -1], [1, -1]] },
] as const;
export type Board = (typeof boards)[number];
export type Placement = { word: string; cells: number[] };
export type Puzzle = { size: number; letters: string[]; words: Placement[]; passage?: Passage };

export function lineBetween(a: number, b: number, size: number) {
  const dx = b % size - a % size;
  const dy = Math.floor(b / size) - Math.floor(a / size);
  if (dx && dy && Math.abs(dx) !== Math.abs(dy)) return [];
  const step = Math.sign(dx) + size * Math.sign(dy);
  return Array.from({ length: Math.max(Math.abs(dx), Math.abs(dy)) + 1 }, (_, i) => a + step * i);
}

function fit(word: string, board: Board, letters: string[]) {
  const { size } = board;
  const starts = shuffle(Array.from({ length: size * size }, (_, i) => i));
  for (const [dx, dy] of shuffle([...board.directions])) {
    for (const start of starts) {
      const x = start % size + (word.length - 1) * dx;
      const y = Math.floor(start / size) + (word.length - 1) * dy;
      if (x < 0 || x >= size || y < 0 || y >= size) continue;
      const cells = lineBetween(start, y * size + x, size);
      if (cells.every((cell, i) => !letters[cell] || letters[cell] === word[i])) return cells;
    }
  }
}

function reverse(word: string) {
  return [...word].reverse().join("");
}

// Never split a phrase or remove a number to make it fit. Avoid nested targets
// such as Adam within Adamah, even in reverse.
export function makePuzzle(pool: string[], board: Board): Puzzle | null {
  const { size, count } = board;
  const candidates = pool.filter(w => /^[a-z]{4,}$/i.test(w) && w.length <= size).map(w => w.toUpperCase());
  const targets: string[] = [];
  for (const word of shuffle(candidates)) {
    if (targets.some(t => [t, reverse(t)].some(other => other.includes(word) || word.includes(other)))) continue;
    targets.push(word);
    if (targets.length === count) break;
  }
  if (targets.length < count) return null;
  const ordered = targets.sort((a, b) => b.length - a.length);
  // Retry a crowded grid, then guarantee a playable board using distinct rows.
  for (let attempt = 0; attempt <= 5; attempt++) {
    const letters = Array<string>(size * size).fill("");
    const words: Placement[] = [];
    const rows = shuffle(Array.from({ length: size }, (_, i) => i));
    for (const word of ordered) {
      const start = rows.pop()! * size + Math.floor(Math.random() * (size - word.length + 1));
      const cells = attempt === 5 ? lineBetween(start, start + word.length - 1, size) : fit(word, board, letters);
      if (!cells) break;
      cells.forEach((cell, i) => { letters[cell] = word[i]!; });
      words.push({ word, cells });
    }
    if (words.length === count) {
      return {
        size, words: words.sort((a, b) => a.word.localeCompare(b.word)),
        letters: letters.map(c => c || alphabet[Math.floor(Math.random() * alphabet.length)]!),
      };
    }
  }
  return null;
}

// A second copy may occur in the random filler. Accept either and highlight
// the exact line the player found. Each target still scores only once.
export function matchLine(puzzle: Puzzle, a: number, b: number) {
  const cells = lineBetween(a, b, puzzle.size);
  const text = cells.map(cell => puzzle.letters[cell]).join("");
  const backwards = reverse(text);
  return puzzle.words.find(({ word }) => word === text || word === backwards)?.word;
}

export type Passage = { reference: string; text: string };

// Use the same intact tokens for placement and highlighting. Keep punctuation
// with the original text and never turn part of a compound into a target.
export function verseParts(text: string) {
  return text.split(/([\p{L}\p{M}\p{N}]+(?:['’‐‑-][\p{L}\p{M}\p{N}]+)*)/gu);
}

const common = new Set("also been from have hath into shall that thee them then they thine this thou unto upon were when which whom will with your".split(" "));

export function versePool(text: string) {
  return [...new Set(verseParts(text).filter(word => /^[a-z]{4,}$/i.test(word))
    .map(word => word.toLowerCase()).filter(word => !common.has(word)))];
}

export function versePuzzle(passages: Passage[], board: Board, previous?: string) {
  for (const passage of shuffle(passages)) {
    if (passage.reference === previous) continue;
    const puzzle = makePuzzle(versePool(passage.text), board);
    if (puzzle) return { ...puzzle, passage };
  }
  return null;
}
