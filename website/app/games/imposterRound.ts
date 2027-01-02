import { shuffle } from "./bookOrder.ts";
import type { Subject } from "./gameSubjects.ts";

export const minPlayers = 3;
export const maxPlayers = 20;
export const suggestedCount = (players: number) => Math.max(1, Math.floor(players / 4));
export const maxImposters = (players: number) => Math.floor((players - 1) / 2);

// These are links between existing subject labels, not extra cards. Both
// ends must be eligible in the current selection. Neither end is fixed as
// the decoy, even for a pair the group has seen before.
export const pairs = [
  ["Moses", "Aaron"], ["Moses", "Joshua"], ["Joshua", "Caleb"],
  ["David", "Solomon"], ["David", "Saul (king of Israel)"], ["David", "Jonathan"],
  ["Elijah", "Elisha"], ["Ruth", "Naomi"], ["Jacob", "Esau"],
  ["Abraham", "Isaac"], ["Rachel", "Leah"], ["Paul", "Silas"],
  ["Peter", "Andrew"], ["Mary Magdalene", "Mary (mother of Jesus)"],
  ["Bethlehem", "Nazareth"], ["Jericho", "Jerusalem"], ["Egypt", "Babylon"],
  ["Red Sea", "Jordan"], ["Mount Sinai", "Mount Carmel"], ["Bethany", "Bethlehem"],
  ["Corinth", "Ephesus"], ["Gethsemane", "Golgotha"],
  ["Sling", "Bow"], ["Helmet", "Shield"], ["Spear", "Bow"],
  ["Harp", "Tambourine"], ["Pillar of cloud", "Pillar of fire"],
  ["Frankincense", "Myrrh"], ["Manna", "Unleavened bread"], ["Lamp", "Lampstand"],
  ["Faith", "Hope"], ["Prayer", "Worship"], ["Grace", "Mercy"],
  ["Wisdom", "Knowledge"], ["Forgiveness", "Mercy"], ["Love", "Kindness"],
  ["Patience", "Endurance"], ["Generosity", "Hospitality"],
  ["Entering the ark", "Leaving the ark"], ["The flood", "The rainbow promise"],
  ["Building the tower", "Confusion of languages"], ["Calming the storm", "Walking on water"],
  ["Jesus washes feet", "The Last Supper"], ["The birth of Jesus", "The shepherds visit"],
  ["The first Passover", "Departure from Egypt"], ["The empty tomb", "The ascension"],
  ["Book of Genesis", "Book of Exodus"], ["Book of Joshua", "Book of Judges"],
  ["Book of Psalms", "Book of Proverbs"], ["Book of Isaiah", "Book of Jeremiah"],
  ["Book of Matthew", "Book of Luke"], ["Book of Mark", "Book of John"],
  ["Book of Romans", "Book of Galatians"], ["Book of Ezra", "Book of Nehemiah"],
] as const;

export type Mode = "No Word" | "Decoy Word";
type Words = readonly [string, string?];
export type Round = {
  words: Words;
  players: number;
  imposters: number[];
  starter: number;
  player: number;
  stage: "covered" | "private" | "clues" | "vote" | "results";
};
export type Action = "show" | "cover" | "pass" | "vote" | "reveal";

export function choices(mode: Mode, subjects: readonly Subject[]): Words[] {
  if (mode === "No Word") return subjects.map(s => [s.name]);
  const allowed = new Set(subjects.map(s => s.name));
  return pairs.filter(([a, b]) => allowed.has(a) && allowed.has(b));
}

export function deal(players: number, count: number, pool: Words[], previous?: Words): Round {
  if (!Number.isInteger(players) || players < minPlayers || players > maxPlayers) throw new RangeError("Invalid player count");
  if (!Number.isInteger(count) || count < 1 || count > maxImposters(players)) throw new RangeError("Invalid imposter count");
  if (!pool.length) throw new RangeError("No subjects selected");
  const available = previous && pool.length > 1
    ? pool.filter(([a, b]) => !(previous.includes(a) && (!b || previous.includes(b))))
    : pool;
  const choice = available[Math.floor(Math.random() * available.length)]!;
  const words: Words = choice[1] && Math.random() < .5 ? [choice[1], choice[0]] : choice;
  const seats = shuffle(Array.from({ length: players }, (_, i) => i + 1));
  return {
    words, players, imposters: seats.slice(0, count).sort((a, b) => a - b),
    starter: 1 + Math.floor(Math.random() * players), player: 1, stage: "covered",
  };
}

// Only No Word imposters receive a role. Don't expose any role-specific
// metadata to the card renderer or announce private text as a live region.
export function cardText(round: Round) {
  if (round.stage !== "private") return;
  return round.imposters.includes(round.player) ? round.words[1] ?? "You’re the imposter" : round.words[0];
}

export function advance(round: Round, action: Action): Round {
  const { stage, player, players } = round;
  if (stage === "covered" && action === "show") return { ...round, stage: "private" };
  if (stage === "private") {
    if (action === "cover") return { ...round, stage: "covered" };
    if (action === "pass") return player === players
      ? { ...round, stage: "clues" }
      : { ...round, player: player + 1, stage: "covered" };
  }
  if (stage === "clues" && action === "vote") return { ...round, stage: "vote" };
  if (stage === "vote" && action === "reveal") return { ...round, stage: "results" };
  return round;
}
