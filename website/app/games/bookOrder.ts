// SHK Game Ideas, #33. The Games checkout has no dependency on a translation.
export const sections = [
  { name: "Torah (Pentateuch)", books: ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy"] },
  { name: "Historical Books", books: ["Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther"] },
  { name: "Poetry and Wisdom", books: ["Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon"] },
  { name: "Major Prophets", books: ["Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel"] },
  { name: "Minor Prophets", books: ["Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi"] },
  { name: "Gospels", books: ["Matthew", "Mark", "Luke", "John"] },
  { name: "Acts", books: ["Acts"] },
  { name: "Pauline Epistles", books: ["Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon"] },
  { name: "Hebrews and the General Epistles", books: ["Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude"] },
  { name: "Revelation", books: ["Revelation"] },
];

export const books = sections.flatMap(section => section.books);
export type Mode = "Build the Line" | "Unscramble";
const ascending = (a: number, b: number) => a - b;

export function shuffle<T>(source: T[]) {
  const deck = [...source];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return deck;
}

export const allBooks = books.map((_, i) => i);
export function startRound(mode: Mode, count: number, source = allBooks) {
  const pool = shuffle(source).slice(0, count);
  const line = mode === "Build the Line" ? pool.splice(0, 2).sort(ascending) : [];
  if (!line.length && pool.every((id, i) => !i || id > pool[i - 1]!)) pool.reverse();
  return { mode, pool, line, missed: new Set<number>(), misses: 0, retry: false, firstTry: 0 };
}

export type Round = ReturnType<typeof startRound>;

export function choose(round: Round, index: number): Round {
  const { mode, pool, line } = round;
  const build = mode === "Build the Line";
  if (!pool.length || index < 0 || index >= (build ? line.length + 1 : pool.length)) return round;
  const target = build ? pool[0]! : Math.min(...pool);
  const position = line.filter(id => id < target).length;
  if (build ? index !== position : pool[index] !== target) {
    return { ...round, missed: new Set(round.missed).add(target), misses: round.misses + 1, retry: true };
  }
  const next = [...line];
  next.splice(position, 0, target);
  return { ...round, line: next, pool: pool.filter(id => id !== target),
    retry: false, firstTry: round.firstTry + Number(!round.missed.has(target)) };
}

export function unplace(round: Round, id: number): Round {
  if (round.mode !== "Unscramble" || !round.line.includes(id) || !round.pool.length) return round;
  return { ...round, line: round.line.filter(book => book !== id), pool: [...round.pool, id],
    firstTry: round.firstTry - Number(!round.missed.has(id)), retry: false };
}

export const prompts = {
  "Which Comes First?": "Pick the earlier of two books.",
  "Book Groups": "Match each book to its Bible section.",
  "Spot the Swap": "Tap the two books that traded places.",
  "Mind the Gap": "Find the missing book or count the books in between.",
  "Name the Neighbors": "Find the book immediately before or after another.",
  "Testament Sprint": "Sort each book into the Old or New Testament.",
};
export type Challenge = keyof typeof prompts;
export const scopes = {
  "Whole Bible": allBooks,
  "Old Testament": allBooks.slice(0, 39),
  "New Testament": allBooks.slice(39),
  ...Object.fromEntries(sections.filter(s => s.books.length >= 4)
    .map(s => [s.name, s.books.map(name => books.indexOf(name))])),
} as Record<string, number[]>;

type Question = { prompt: string; choices: string[]; correct: number[] };
const nameOf = (id: number) => books[id]!;
function single(prompt: string, answer: string, others: string[]): Question {
  const choices = shuffle([answer, ...shuffle(others.filter(v => v !== answer)).slice(0, 3)]);
  return { prompt, choices, correct: [choices.indexOf(answer)] };
}

export function questions(mode: Challenge, source: number[], count: number, harder: boolean) {
  const result: Question[] = [];
  const first = source[0]!;
  const last = source.at(-1)!;
  const names = source.map(nameOf);
  const anchors = mode === "Mind the Gap" && !harder ? source.slice(1,-1) : source;
  let deck: number[] = [];
  function make(id: number): Question {
    const name = nameOf(id);
    switch (mode) {
      case "Which Comes First?": {
        const other = shuffle(source.filter(n => n !== id && (!harder || Math.abs(n-id) <= 2)))[0]!;
        return single(mode, nameOf(Math.min(id, other)), [nameOf(Math.max(id, other))]);
      }
      case "Book Groups": {
        const group = sections.find(s => s.books.includes(name))!;
        return single("Which section includes " + name + "?", group.name,
          sections.filter(s => s.books.some(book => names.includes(book))).map(s => s.name));
      }
      case "Testament Sprint":
        return { prompt: name, choices: ["Old Testament", "New Testament"], correct: [Number(id >= 39)] };
      case "Name the Neighbors": {
        const after = id === first || (id !== last && Math.random() < .5);
        return single("What comes right " + (after ? "after " : "before ") + name + "?",
          nameOf(id + (after ? 1 : -1)), names.filter(n => n !== name));
      }
      case "Mind the Gap": {
        if (!harder) return single(nameOf(id-1) + "  ·  ?  ·  " + nameOf(id+1), name,
          source.filter(n => Math.abs(n-id) > 1).map(nameOf));
        const other = shuffle(source.filter(n => n !== id))[0]!;
        const gap = Math.abs(other-id)-1;
        const base = Math.max(0,Math.min(source.length-5,gap-Math.floor(Math.random()*4)));
        return single("How many books are between " + nameOf(Math.min(id,other)) + " and " +
          nameOf(Math.max(id,other)) + "?", String(gap),
          [0,1,2,3].map(n => base+n).filter(n => n <= source.length-2).map(String));
      }
      case "Spot the Swap": {
        const length = Math.min(5, source.length);
        const start = Math.min(id, last-length+1);
        const choices = books.slice(start,start+length);
        const left = Math.floor(Math.random()*(length-1));
        const right = left + (harder ? 1 : 1 + Math.floor(Math.random()*(length-left-1)));
        [choices[left],choices[right]] = [choices[right]!,choices[left]!];
        return { prompt: "Which two books traded places?", choices, correct: [left,right] };
      }
    }
  }
  const key = (q: Question) => q.prompt + "|" + (mode === "Spot the Swap" ? q.choices : [...q.choices].sort()).join("|");
  let repeats = 0;
  while (result.length < count) {
    if (!deck.length) deck = shuffle(anchors);
    const q = make(deck.pop()!);
    if (result.length && key(result.at(-1)!) === key(q) && repeats++ < 5) continue;
    repeats = 0;
    result.push(q);
  }
  return result;
}

export function startChallenge(mode: Challenge, source: number[], count: number, harder: boolean) {
  return { deck: questions(mode,source,count,harder), index: 0, score: 0, misses: 0, retry: false, pick: null as number | null };
}
type ChallengeRound = ReturnType<typeof startChallenge>;

export function answer(round: ChallengeRound, index: number): ChallengeRound {
  const q = round.deck[round.index];
  if (!q || q.choices[index] === undefined) return round;
  const pair = q.correct.length === 2;
  if (pair && round.pick === null) return { ...round, pick: index };
  if (round.pick === index) return { ...round, pick: null };
  if (!q.correct.includes(index) || (pair && !q.correct.includes(round.pick!))) {
    return { ...round, retry: true, misses: round.misses+1, pick: null };
  }
  return { ...round, index: round.index+1, score: round.score+Number(!round.retry), pick: null, retry: false };
}
