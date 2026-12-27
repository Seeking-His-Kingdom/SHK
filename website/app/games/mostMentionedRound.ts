// Only the small, accepted KJV ranking is used by the local preview.
// Attribution and the rules for combining namesakes are in MostMentioned.tsx.
import ranking from "../../../tools/most-mentioned/data/names.json" with { type: "json" };

export type Entry = (typeof ranking)[number];
export type Pool = 25 | 50 | 100 | "All";
export type Length = 5 | 10 | 20 | "Streak" | "Endless";

export function entriesFor(limit: Pool) {
  return limit === "All" ? ranking : ranking.filter(row => row.rank <= limit);
}

function spelling(word: string) {
  return word.toLowerCase().replaceAll("æ", "ae").replace(/[-\s‐‑–—]/g, "");
}

// Preserve distinct printed spellings. A repeated guess cannot earn a second
// point for another spelling that happens to share the same keyboard form.
export function guessName(input: string, entries: Entry[], found: ReadonlySet<string>) {
  const typed = input.trim().toLowerCase();
  const key = spelling(typed);
  if (!key) return { status: "empty" } as const;
  const matches = entries.filter(row => spelling(row.name) === key);
  const hit = matches.find(row => row.name.toLowerCase() === typed) ?? matches[0];
  if (hit) {
    const variant = matches.find(row => row !== hit && !found.has(row.name));
    return { status: found.has(hit.name) ? "repeat" : "found", entry: hit, variant } as const;
  }
  const outside = ranking.find(row => spelling(row.name) === key);
  return outside ? { status: "outside", entry: outside } as const : { status: "unknown" } as const;
}

function draw<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)]!;
}

function pair(entries: Entry[], first = draw(entries), previous?: Entry) {
  const choices = entries.filter(row => row.mentions !== first.mentions);
  const fresh = choices.filter(row => row !== previous);
  return [first, draw(fresh.length ? fresh : choices)] as const;
}

export function newComparison(entries: Entry[], chain: boolean, length: Length) {
  return { entries, chain, length, names: pair(entries), correct: 0, attempts: 0, streak: 0,
    best: 0, picked: null as 0 | 1 | null };
}

export type Comparison = ReturnType<typeof newComparison>;

export function comparisonDone(q: Comparison) {
  return typeof q.length === "number" ? q.attempts >= q.length :
    q.length === "Streak" && q.correct !== q.attempts;
}

export function compareNames(q: Comparison, picked: 0 | 1) {
  if (q.picked !== null || comparisonDone(q)) return q;
  const right = q.names[picked].mentions > q.names[1 - picked]!.mentions;
  const streak = right ? q.streak + 1 : 0;
  return { ...q, picked, streak, best: Math.max(streak, q.best),
    correct: q.correct + Number(right), attempts: q.attempts + 1 };
}

export function nextComparison(q: Comparison) {
  if (q.picked === null || comparisonDone(q)) return q;
  const [a,b] = q.names;
  const names = q.chain ? pair(q.entries, b, a) : pair(q.entries.filter(row => row !== a && row !== b));
  return { ...q, names, picked: null };
}

export function newLine(entries: Entry[], lives: number) {
  const line = [...pair(entries)].sort((a,b) => b.mentions - a.mentions);
  const deck = entries.filter(row => !line.includes(row));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return { line, deck, lives, score: 0, last: null as { entry: Entry; right: boolean } | null };
}

export type Line = ReturnType<typeof newLine>;

export function placeName(round: Line, slot: number): Line {
  const { line, deck, lives, score } = round;
  const entry = deck[0];
  if (!entry || !lives || round.last || !Number.isInteger(slot) || slot < 0 || slot > line.length) return round;
  const right = (line[slot - 1]?.mentions ?? Infinity) >= entry.mentions &&
    (line[slot]?.mentions ?? 0) <= entry.mentions;
  const result = [...line];
  // On a miss teach the correct position and move on. Allow either side of every tie.
  const before = line.findIndex(row => row.mentions < entry.mentions);
  result.splice(right ? slot : before < 0 ? line.length : before, 0, entry);
  return { line: result, deck: deck.slice(1), lives: lives - Number(!right),
    score: score + Number(right), last: { entry, right } };
}
