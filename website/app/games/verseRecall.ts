import { shuffle } from "./bookOrder.ts";
import { tokens } from "./versePuzzle.ts";

export const amounts = ["A few", "Half", "All"] as const;
export type Amount = typeof amounts[number];

// Keep the original words for display. Matching ignores case, apostrophe
// styles, hyphens and punctuation without accepting partial words.
function key(word: string) {
  return word.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

export type Recall = {
  hidden: string[];
  found: string[];
  given: string[];
  lengths: boolean;
};

export function startRecall(text: string, amount: Amount): Recall {
  const words = [...new Set(tokens(text).map(key).filter(Boolean))];
  const count = amount === "All" ? words.length :
    amount === "Half" ? Math.ceil(words.length / 2) : Math.min(3, Math.ceil(words.length / 4));
  const order = shuffle(words);
  // Favor meaningful blanks for the shortest challenge, without a word bank.
  if (amount === "A few") order.sort((a, b) => Number(b.length >= 4) - Number(a.length >= 4));
  return { hidden: order.slice(0, count), found: [], given: [], lengths: false };
}

export function remaining(state: Recall) {
  return state.hidden.filter(w => !state.found.includes(w) && !state.given.includes(w));
}

export function guess(state: Recall, value: string) {
  const submitted = new Set(tokens(value).map(key));
  const matched = remaining(state).filter(w => submitted.has(w));
  return matched.length ? { ...state, found: [...state.found, ...matched] } : state;
}

export function assist(state: Recall, finish = false) {
  if (!finish && !state.lengths) return { ...state, lengths: true };
  const left = remaining(state);
  return { ...state, given: [...state.given, ...(finish ? left : left.slice(0, 1))] };
}

// Keep whitespace, punctuation and case as supplied by the selected edition.
// A blank has no answer in its DOM text or accessible label.
export function recallLine(text: string, state: Recall) {
  const missing = new Set(remaining(state));
  return text.split(/(\s+)/u).map(part => {
    const word = key(part);
    if (!word || !state.hidden.includes(word)) return { text: part, kind: "plain" as const };
    if (!missing.has(word)) return { text: part, kind: state.found.includes(word) ? "found" as const : "given" as const };
    const token = tokens(part)[0]!;
    const start = part.indexOf(token);
    return { kind: "blank" as const, length: state.lengths ? word.length : undefined,
      prefix: part.slice(0, start), suffix: part.slice(start + token.length) };
  });
}
