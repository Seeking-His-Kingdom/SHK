// SHK subject pilot, local playtest only. Each person gets one role and story
// setting here. Other roles, aliases and passages remain in the source catalog.
// Role evidence may come from another book. Only the story determines location.
// Broad periods for the selected story, in narrative order. A person's
// other appearances (for example Peter in Acts) do not change this clue.
export const eras = [
  "Beginnings", "Patriarchs", "Exodus", "Kings", "Exile and return", "Life of Jesus", "Early church",
] as const;

// Count distinct reference_id values per person_id, including aliases and
// titles. Count each verse once even if multiple labels point to the same person.
// BibleData 1.0 (Brady Stephenson, CC BY 4.0) via the SHK pilot identity map.
// https://github.com/BradyStephenson/bible-data/blob/720a8da6d220ff676e424c468069c7d67be2ca49/BibleData-PersonVerse.csv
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
  era: typeof eras[number];
  id: string;
  label: string;
  aliases?: string[];
  role: string;
  story: string;
  roleRef?: string;
};

const profiles: Profile[] = [
  {
    id: "shk-person-0001", gender: "Man", verses: 178, // Saul_2
    era: "Early church", label: "Paul", aliases: ["Saul", "Saul of Tarsus"],
    role: "Apostle", story: "Acts 14:14",
  },
  {
    id: "shk-person-0003", gender: "Man", verses: 189, // Joseph_1
    era: "Patriarchs", label: "Joseph (son of Jacob and Rachel)", aliases: ["Joseph", "Zaphnath-paaneah"],
    role: "Governor", story: "Genesis 42:6",
  },
  {
    id: "shk-person-0005", gender: "Man", verses: 954, // David_1
    era: "Kings", label: "David", aliases: ["King David"],
    role: "King", story: "2 Samuel 5:3",
  },
  {
    id: "shk-person-0006", gender: "Man", verses: 47, // Noah_1
    era: "Beginnings", label: "Noah",
    role: "Farmer", story: "Genesis 9:20",
  },
  {
    id: "shk-person-0009", gender: "Man", verses: 786, // Moses_1
    era: "Exodus", label: "Moses",
    role: "Prophet", story: "Deuteronomy 34:10",
  },
  {
    id: "shk-person-0010", gender: "Woman", verses: 12, // Miriam_1
    era: "Exodus", label: "Miriam",
    role: "Prophetess", story: "Exodus 15:20",
  },
  {
    id: "shk-person-0012", gender: "Woman", verses: 45, // Hadassah_1
    era: "Exile and return", label: "Esther", aliases: ["Hadassah", "Queen Esther"],
    role: "Queen", story: "Esther 2:17",
  },
  {
    id: "shk-person-0013", gender: "Man", verses: 72, // Daniel_2
    era: "Exile and return", label: "Daniel", aliases: ["Belteshazzar"],
    role: "Administrator", story: "Daniel 6:1–3",
  },
  {
    id: "shk-person-0014", gender: "Man", verses: 24, // Jonah_1
    era: "Kings", label: "Jonah",
    role: "Prophet", story: "Jonah 1:1–3", roleRef: "2 Kings 14:25",
  },
  {
    id: "shk-person-0015", gender: "Man", verses: 94, // John_1
    era: "Life of Jesus", label: "John the Baptist", aliases: ["John"],
    role: "Prophet", story: "Matthew 11:9–11",
  },
  {
    id: "shk-person-0016", gender: "Man", verses: 176, // Simon_1
    era: "Life of Jesus", label: "Peter", aliases: ["Simon", "Simon Peter", "Cephas"],
    role: "Apostle", story: "Matthew 10:2",
  },
  {
    id: "shk-person-0018", gender: "Woman", verses: 14, // Mary_2
    era: "Life of Jesus", label: "Mary Magdalene", aliases: ["Mary"],
    role: "Follower of Jesus", story: "John 20:1", roleRef: "Matthew 27:55–56",
  },
  {
    id: "shk-person-0020", gender: "Woman", verses: 2, // Lydia_1
    era: "Early church", label: "Lydia",
    role: "Seller of purple", story: "Acts 16:14",
  },
];

export type Person = Profile & {
  section: string;
  testament: "Old" | "New";
  letters: number;
  frequency: ReturnType<typeof frequencyBand>;
};
export type Round = { answer: Person; guesses: Person[] };
export const guessLimit = 6;

export function makeRoster(sections: { name: string; books: string[] }[]): Person[] {
  const firstNew = sections.findIndex(s => s.books.includes("Matthew"));
  if (firstNew < 0) throw Error("Missing Gospel section");
  return profiles.map(p => {
    const book = p.story.slice(0, p.story.lastIndexOf(" "));
    const index = sections.findIndex(s => s.books.includes(book));
    if (index < 0) throw Error("Unknown story book " + book);
    // Use the displayed name, ignoring spaces and parenthetical qualifiers.
    const letters = p.label.split("(")[0]!.match(/\p{L}/gu)?.length ?? 0;
    return { ...p, letters, frequency: frequencyBand(p.verses), section: sections[index]!.name, testament: index < firstNew ? "Old" : "New" };
  });
}

export function compare(guess: Person, answer: Person) {
  const eraGap = eras.indexOf(answer.era) - eras.indexOf(guess.era);
  return {
    section: guess.section === answer.section ? "match" :
      guess.testament === answer.testament ? "partial" : "different",
    role: guess.role === answer.role ? "match" : "different",
    era: eraGap === 0 ? "match" : eraGap < 0 ? "earlier" : "later",
    frequency: guess.frequency.min === answer.frequency.min ? "match" :
      guess.frequency.min < answer.frequency.min ? "higher" : "lower",
    gender: guess.gender === answer.gender ? "match" : "different",
    length: answer.letters === guess.letters ? "match" :
      answer.letters < guess.letters ? "fewer" : "more",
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

// Step by five through the 13 stable pilot IDs to cover every person before repeating.
export function dailyRound(people: Person[], day: number): Round {
  const index = ((day * 5) % people.length + people.length) % people.length;
  return { answer: people[index]!, guesses: [] };
}

export function randomRound(people: Person[], previous?: Person, random = Math.random): Round {
  const options = people.filter(p => p.id !== previous?.id);
  return { answer: options[Math.floor(random() * options.length)]!, guesses: [] };
}
