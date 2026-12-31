import snapshot from "../../staging-assets/scripture/curated/subjects.v1.json" with { type: "json" };
import { parseCitation } from "../shared/scripture/citation.ts";

// SHK's game groups cover the books used by the current roster. A new book
// needs a rule before a passage from it can be used.
const patriarchs = { book: "Genesis", chapter: 11, verse: 26 };
const exile = { book: "2 Kings", chapter: 25, verse: 1 };
const eraRules = [
  { name: "Beginnings", books: [{ ...patriarchs, side: "before" }] },
  { name: "Patriarchs", books: [{ ...patriarchs, side: "from" }] },
  { name: "Exodus", books: ["Exodus", "Leviticus", "Numbers", "Deuteronomy"] },
  { name: "Kings", books: ["1 Samuel", "2 Samuel", "1 Kings", { ...exile, side: "before" },
    "1 Chronicles", "Isaiah", "Jeremiah", "Hosea", "Amos", "Jonah"] },
  { name: "Exile and return", books: [{ ...exile, side: "from" }, "Ezra", "Nehemiah", "Esther",
    "Ezekiel", "Daniel", "Haggai"] },
  { name: "Life of Jesus", books: ["Matthew", "Mark", "Luke", "John"] },
  { name: "Early church", books: ["Acts", "2 Corinthians", "Ephesians", "Colossians"] },
] as const;

export const eras = eraRules.map(rule => rule.name);
export const eraGroups = eraRules.map(({ name, books }) => ({
  name,
  books: books.map(entry => typeof entry === "string" ? entry :
    `${entry.book} ${entry.side} ${entry.chapter}:${entry.verse}`),
}));

function storyLocation(story: string) {
  const citation = parseCitation(story, "KJV");
  if (!citation?.first) throw Error("Invalid Scriptle story " + story);
  const { book, chapter, first } = citation;
  const rule = eraRules.find(group => group.books.some(entry => {
    if (typeof entry === "string") return entry === book;
    if (entry.book !== book) return false;
    const before = chapter < entry.chapter || (chapter === entry.chapter && first < entry.verse);
    return entry.side === "before" ? before : !before;
  }));
  if (!rule) throw Error("Missing Scriptle era rule for " + story);
  return { book, era: rule.name };
}

export const frequencyBands = [
  { label: "Very rare", min: 1 },
  { label: "Rare", min: 6 },
  { label: "Occasional", min: 21 },
  { label: "Frequent", min: 51 },
  { label: "Very frequent", min: 151 },
].map((band, i, all) => {
  const next = all[i + 1];
  return { ...band, range: next ? band.min + "–" + (next.min - 1) : band.min + "+" };
});

export function frequencyBand(verses: number) {
  if (!Number.isSafeInteger(verses) || verses < 1) throw Error("Missing verse count");
  let band = frequencyBands[0]!;
  for (const candidate of frequencyBands) {
    if (verses < candidate.min) break;
    band = candidate;
  }
  return band;
}

type Profile = {
  gender: "Man" | "Woman";
  verses: number;
  id: string;
  label: string;
  aliases?: string[];
  story: string;
};

type PilotEntry = Pick<Profile, "id" | "story"> & { qualified?: boolean };

// This ordered list is Scriptle's eligibility and story selection for the pilot.
const pilot: PilotEntry[] = [
  { id: "shk-person-0001", story: "Acts 14:14" },
  { id: "shk-person-0003", story: "Genesis 42:6", qualified: true },
  { id: "shk-person-0005", story: "2 Samuel 5:3" },
  { id: "shk-person-0006", story: "Genesis 9:20" },
  { id: "shk-person-0009", story: "Deuteronomy 34:10" },
  { id: "shk-person-0010", story: "Exodus 15:20" },
  { id: "shk-person-0012", story: "Esther 2:17" },
  { id: "shk-person-0013", story: "Daniel 6:1–3" },
  { id: "shk-person-0014", story: "Jonah 1:1–3" },
  { id: "shk-person-0015", story: "Matthew 11:9–11" },
  { id: "shk-person-0016", story: "Matthew 10:2" },
  { id: "shk-person-0018", story: "John 20:1" },
  { id: "shk-person-0020", story: "Acts 16:14" },
];

const peopleById = new Map(snapshot.subjects.filter(subject => subject.category === "People")
  .map(subject => [subject.id, subject]));

const profiles = pilot.map(({ qualified, ...entry }): Profile => {
  const subject = peopleById.get(entry.id);
  const verses = subject?.verseFrequency?.count;
  const gender = subject?.gender?.value;
  if (!subject || !verses || (gender !== "male" && gender !== "female") || (qualified && !subject.qualifier)) {
    throw Error("Incomplete Scriptle subject " + entry.id);
  }
  const aliases = subject.aliases.map(alias => alias.value);
  if (qualified) aliases.unshift(subject.name);
  return {
    ...entry,
    label: qualified ? subject.name + " (" + subject.qualifier + ")" : subject.name,
    ...(aliases.length ? { aliases } : {}),
    gender: gender === "male" ? "Man" : "Woman",
    verses,
  };
});

export type Person = Profile & {
  era: typeof eras[number];
  section: string;
  testament: "Old" | "New";
  letters: number;
  frequency: ReturnType<typeof frequencyBand>;
};
export type Round = { answer: Person; guesses: Person[] };
export const guessLimit = 6;

export type ScriptlePreview = { originalIds: string[]; profiles: Profile[] };

export function makeRoster(sections: { name: string; books: string[] }[], preview?: ScriptlePreview): Person[] {
  const firstNew = sections.findIndex(s => s.books.includes("Matthew"));
  if (firstNew < 0) throw Error("Missing Gospel section");
  if (preview && (preview.originalIds.length !== profiles.length ||
    profiles.some((p, i) => preview.originalIds[i] !== p.id))) {
    throw Error("Scriptle preview does not match the pilot order");
  }
  const ids = new Set<string>();
  const roster = [...profiles, ...(preview?.profiles ?? [])].map((p): Person => {
    const { book, era } = storyLocation(p.story);
    const index = sections.findIndex(s => s.books.includes(book));
    if (index < 0) throw Error("Unknown story book " + book);
    // Use the displayed name, ignoring spaces and parenthetical qualifiers.
    const letters = p.label.split("(")[0]!.match(/\p{L}/gu)?.length ?? 0;
    const section = sections[index]!.name;
    const frequency = frequencyBand(p.verses);
    if (!letters || !["Man", "Woman"].includes(p.gender)) {
      throw Error("Incomplete Scriptle clues for " + p.id);
    }
    if (ids.has(p.id)) throw Error("Duplicate Scriptle identity: " + p.id);
    ids.add(p.id);
    return { ...p, letters, frequency, section, era, testament: index < firstNew ? "Old" : "New" };
  });
  // Distinct displayed names are essential for a directional clue. Never
  // sort the roster itself, since its order also determines the Daily answer.
  const sorted = [...roster].sort(compareNames);
  for (let i = 1; i < sorted.length; i++) {
    if (compareNames(sorted[i - 1]!, sorted[i]!) === 0) {
      throw Error("Duplicate Scriptle name: " + sorted[i]!.label);
    }
  }
  return roster;
}

// Resolve against the full roster, including previous guesses. Guessing one
// Mary should never silently select another the next time "Mary" is typed.
export function resolveName(people: Person[], query: string, pickedId?: string) {
  const typed = query.trim().toLowerCase();
  const exact = people.filter(p => [p.label, ...p.aliases ?? []].some(s => s.toLowerCase() === typed));
  const selected = pickedId ? exact.find(p => p.id === pickedId) : exact.length === 1 ? exact[0] : undefined;
  return { selected, exact };
}

// The arrow follows the same English A–Z list as the picker, including
// qualifiers for namesakes. Aliases only help a player find a person.
const byName = new Intl.Collator("en", { sensitivity: "base" });
export function compareNames(a: Person, b: Person) {
  return byName.compare(a.label, b.label);
}

export function initial(person: Person) {
  return person.label.charAt(0).toUpperCase();
}

export function eraGap(guess: Person, answer: Person) {
  return eras.indexOf(answer.era) - eras.indexOf(guess.era);
}

export function compare(guess: Person, answer: Person) {
  const gap = eraGap(guess, answer);
  return {
    name: guess.id === answer.id ? "match" : compareNames(answer, guess) < 0 ? "earlier" : "later",
    length: answer.letters === guess.letters ? "match" :
      answer.letters < guess.letters ? "fewer" : "more",
    gender: guess.gender === answer.gender ? "match" : "different",
    section: guess.section === answer.section ? "match" :
      guess.testament === answer.testament ? "partial" : "different",
    era: gap === 0 ? "match" : gap < 0 ? "earlier" : "later",
    frequency: guess.frequency.min === answer.frequency.min ? "match" :
      guess.frequency.min < answer.frequency.min ? "higher" : "lower",
  } as const;
}

export function outcome({ guesses, answer }: Round) {
  if (guesses.at(-1)?.id === answer.id) return "won";
  return guesses.length >= guessLimit ? "lost" : "playing";
}

export function submitGuess(round: Round, person: Person): Round {
  if (outcome(round) !== "playing" || round.guesses.some(p => p.id === person.id)) return round;
  return { ...round, guesses: [...round.guesses, person] };
}

// Keep the original step of five when it visits everyone. Otherwise
// advance to the first step with no common factor with the roster size.
export function dailyStep(size: number) {
  if (!Number.isSafeInteger(size) || size < 1) throw Error("Empty Scriptle roster");
  for (let step = 5; ; step++) {
    let a = size, b = step;
    while (b) [a, b] = [b, a % b];
    if (a === 1) return step;
  }
}

export function dailyRound(people: Person[], day: number): Round {
  const size = people.length;
  const index = ((day * dailyStep(size)) % size + size) % size;
  return { answer: people[index]!, guesses: [] };
}

export function randomRound(people: Person[], previous?: Person, random = Math.random): Round {
  if (!people.length) throw Error("Empty Scriptle roster");
  const options = previous && people.length > 1 ? people.filter(p => p.id !== previous.id) : people;
  return { answer: options[Math.floor(random() * options.length)]!, guesses: [] };
}
