import { reviewGames } from "./reviewGames.ts";
import staged from "../../staging-assets/games/game-subjects.v1.json" with { type: "json" };
import snapshot from "../../staging-assets/scripture/curated/subjects.v1.json" with { type: "json" };
import { bibleBookSections } from "../shared/scripture/book-catalog.ts";

// These are local playtest selections. A new record or reordered evidence in
// the shared snapshot must not silently change eligibility or passage choice.
const readings: Record<string, string> = {
  "shk-person-0001": "ACT.21.39",
  "shk-person-0002": "1SA.9.1-2",
  "shk-person-0003": "GEN.30.22-25",
  "shk-person-0004": "MAT.1.16",
  "shk-person-0005": "1SA.17.12",
  "shk-person-0006": "GEN.5.28-29",
  "shk-person-0007": "GEN.17.4-5",
  "shk-person-0008": "GEN.17.15",
  "shk-person-0009": "EXO.2.10",
  "shk-person-0010": "EXO.15.20",
  "shk-person-0011": "RUT.1.22",
  "shk-person-0012": "EST.2.7",
  "shk-person-0013": "DAN.10.11",
  "shk-person-0014": "JON.1.1",
  "shk-person-0015": "LUK.3.2-3",
  "shk-person-0016": "MAT.4.18",
  "shk-person-0017": "MAT.1.18",
  "shk-person-0018": "LUK.8.2",
  "shk-person-0019": "LUK.10.38",
  "shk-person-0020": "ACT.16.14",
  "shk-place-0001": "LUK.2.4",
  "shk-place-0002": "1SA.17.1-4",
  "shk-thing-0001": "LUK.2.7",
  "shk-thing-0002": "1SA.17.40",
  "shk-idea-0001": "HEB.11.7-8",
  "shk-idea-0002": "DAN.6.10",
  "shk-event-0001": "LUK.2.4-7",
  "shk-event-0002": "1SA.17.40-50",
};

const qualifiers: Record<string, string> = {
  "shk-person-0002": "king of Israel",
  "shk-person-0003": "son of Jacob",
  "shk-person-0004": "husband of Mary",
  "shk-person-0017": "mother of Jesus",
};

export type Subject = {
  id: string;
  category: string;
  name: string;
  playableSpelling: string;
  aliases: readonly string[];
  reference?: string;
};

export const categories = ["People", "Places", "Things", "Ideas", "Events", "Bible books"];
const books = bibleBookSections.map(section => section.books).flat();
const byId = new Map(snapshot.subjects.map(row => [row.id, row]));

function formatReading(address: string) {
  const [code, chapter, span] = address.split(".");
  const book = books.find(b => b.id === code);
  if (!book || !chapter || !span) throw Error("Invalid game reading: " + address);
  return book.name + " " + chapter + ":" + span.replace("-", "–");
}

const subjects: Subject[] = Object.entries(readings).map(([id, address]) => {
  const row = byId.get(id);
  if (!row || !row.playableSpelling || !categories.includes(row.category)) {
    throw Error("Missing game subject or spelling: " + id);
  }
  const reference = row.references.includes(address) ? formatReading(address) : undefined;
  return {
    id,
    category: row.category,
    name: qualifiers[id] ? row.name + " (" + qualifiers[id] + ")" : row.name,
    playableSpelling: row.playableSpelling,
    aliases: row.aliases.map(a => a.value),
    reference,
  };
});

const bookSubjects: Subject[] = books.map(book => ({
  id: "book-" + book.id,
  category: "Bible books",
  name: "Book of " + book.name,
  playableSpelling: book.name,
  aliases: [book.id, ...book.aliases],
}));

type Game = "twenty" | "passphrase" | "hangman";
export type SubjectPreview = {
  pilotSha256: string;
  subjects: {
    id: string;
    category: string;
    name: string;
    qualifier?: string;
    aliases?: string[];
    games: Game[];
    reading?: string;
  }[];
};

// Each subject has one identity. Categories and spelling deduplication apply
// after the per-game selection, so a hold in one game cannot hide another.
export function createSubjectPools(preview?: SubjectPreview) {
  if (preview && preview.pilotSha256 !== snapshot.metadata.sources.gameSubjects.sha256) {
    throw Error("Regenerate local Game Subjects for the current pilot");
  }
  const pools = { twenty: [...subjects], passphrase: [...subjects], hangman: [...subjects] };
  for (const row of preview?.subjects ?? []) {
    const subject: Subject = {
      id: row.id,
      category: row.category,
      name: row.qualifier ? row.name + " (" + row.qualifier + ")" : row.name,
      playableSpelling: row.name,
      aliases: row.aliases ?? [],
      reference: row.reading ? formatReading(row.reading) : undefined,
    };
    for (const game of row.games) pools[game].push(subject);
  }
  for (const pool of Object.values(pools)) pool.push(...bookSubjects);
  return (game: Game, allowed: string[]) => pools[game].filter(item => allowed.includes(item.category));
}

async function localSubjects() {
  const files = import.meta.glob<SubjectPreview>("../../local-preview/game-subjects.v1.json", { import: "default" });
  return Object.values(files)[0]?.();
}

const local = import.meta.env?.DEV ? await localSubjects() : undefined;
export const eligibleSubjects = createSubjectPools(local ?? (reviewGames ? staged as SubjectPreview : undefined));

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

// Search names and aliases privately. They never become extra draw tickets.
export function searchSubjects(pool: Subject[], query: string) {
  const text = normalize(query);
  if (!text) return pool;
  const words = text.split(" ");
  return pool.filter(item => {
    const names = [item.playableSpelling, ...item.aliases, item.category];
    return normalize(item.name).startsWith(text) || names.some(name => {
      const tokens = normalize(name).split(" ");
      return words.every(word => tokens.some(token => token.startsWith(word)));
    });
  });
}
