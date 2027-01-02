import bibleInAYear from "../../data/bible-in-a-year.v1.json" with { type: "json" };
import kjvChapterLengths from "../../data/kjv-chapter-lengths.v1.json" with { type: "json" };
import { parsePassageReference, type PassageReference } from "./preview-references.ts";
import { nativeReferences, verifiedSplitEdition } from "./split-verse-pairs.ts";
import index from "../../../staging-assets/scripture/index.json" with { type: "json" };
import type { DailyEdition } from "./daily-edition.ts";
import { dailyPsalm } from "./daily-date.ts";
import { devotionalProviders } from "./external-study-links.ts";

const planByDate: Readonly<Record<string, { day: number; passages: readonly string[] } | undefined>> = bibleInAYear.readingsByDate;
const kjvBooks: Readonly<Record<string, { id: string; chapterLengths: readonly number[] } | undefined>> = kjvChapterLengths;

// Match the reading boundaries to the verse numbering in our KJV.
const kjvReferences: Readonly<Record<string, string | undefined>> = {
  "2 Corinthians 13:1–13": "2 Corinthians 13:1–14",
  "3 John 1:13–15": "3 John 1:13–14",
  "Revelation 12:18–13:18": "Revelation 13:1–18",
};

function chapterLinks(passage: PassageReference) {
  const name = names.get(passage.book);
  const book = name && kjvBooks[name];
  if (!book || !passage.verse) throw new Error("Missing KJV chapter data for " + passage.book);
  const first = Number(passage.chapter);
  const last = Number(passage.endChapter ?? passage.chapter);
  const startVerse = passage.verse;
  const endVerse = passage.endVerse ?? startVerse;
  return book.chapterLengths.slice(first - 1, last).map((chapterLength, offset) => {
    const chapter = first + offset;
    const from = chapter === first ? startVerse : "1";
    const to = chapter === last ? endVerse : String(chapterLength);
    const range = from === to ? from : `${from}-${to}`;
    return {
      book: book.id, chapter, first: Number(from), last: Number(to),
      reference: `${name} ${chapter}:${range.replace("-", "–")}`,
      address: `${book.id}.${chapter}.${range}`,
    };
  });
}

const names = new Map(Object.entries(kjvChapterLengths).map(([name, { id }]) => [id, name]));

export { devotionalDate, devotionalMode, devotionalSearch } from "./devotional-link.ts";

// Daily's combined external links need one edition. Immersive Bible can check each passage separately.
// Matching just the endpoints would miss omitted or relocated verses inside a range.
function coversPlan(edition: DailyEdition, chapters: ReturnType<typeof chapterLinks>) {
  if (edition === "kjv") return true;
  const pin = index.editions.find(item => item.id === edition);
  if (!pin || !verifiedSplitEdition(pin)) return false;
  for (const { book, chapter, first, last } of chapters) {
    for (let n = first; n <= last; n++) {
      const source = [book, chapter, n].join(".");
      const refs = nativeReferences(edition, source);
      if (refs.length !== 1 || refs[0] !== source) return false;
    }
  }
  return true;
}

function scheduledReadings(date: string) {
  const key = date.slice(5);
  const plan = planByDate[key];
  if (!plan && key !== "02-29") throw new Error("Missing Bible in a Year reading for " + key);
  // Daily Psalm and Daily Proverb have independent schedules. Exclude those books
  // before checking edition coverage or building any reader or provider links.
  const readings = (plan?.passages ?? []).map(source => {
    const ref = kjvReferences[source] ?? source;
    const passage = parsePassageReference(ref, names);
    if (!passage?.verse) throw new Error("Invalid devotional reading " + ref);
    return { ref, passage };
  }).filter(({ passage }) => passage.book !== "PSA" && passage.book !== "PRO");
  const label = new Date(date).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });
  return { day: plan?.day, label, readings };
}

export function devotionalReaderPlan(date: string, requested: DailyEdition, reading: string | null) {
  const { day, label, readings } = scheduledReadings(date);
  const psalm = dailyPsalm(date);
  const proverb = Number(date.slice(-2));
  if (psalm !== null) readings.push({ ref: `Psalm ${psalm}`, passage: { book: "PSA", chapter: String(psalm) } });
  readings.push({ ref: `Proverbs ${proverb}`, passage: { book: "PRO", chapter: String(proverb) } });

  const position = reading && /^[1-9]\d*$/.test(reading) ? Number(reading) : 1;
  const active = position <= readings.length ? position - 1 : 0;
  const { passage, ref } = readings[active]!;
  // A whole Psalm or Proverb uses the chapter as printed in the chosen edition.
  const edition = !passage.verse || coversPlan(requested, chapterLinks(passage)) ? requested : "kjv";
  return {
    date, day, label, active, passage, references: readings.map(item => item.ref), requested, edition,
    notice: edition === requested ? undefined :
      `Showing ${ref} in KJV because some verses are missing or numbered differently in ${requested.toUpperCase()}. Your translation choice still applies to the other readings.`,
  };
}

export type DevotionalReaderPlan = ReturnType<typeof devotionalReaderPlan>;

export function devotionalPlan(date: string, requested: DailyEdition = "kjv") {
  const { day, label, readings } = scheduledReadings(date);
  const references = readings.map(reading => reading.ref);
  const passages = readings.map(reading => reading.passage);
  const ranges = passages.flatMap(chapterLinks);
  const edition = coversPlan(requested, ranges) ? requested : "kjv";
  const providers = devotionalProviders(edition);
  const { version, code } = providers.youVersion;
  const chapters = ranges.map(({ reference, address }) => ({
    reference, youVersion: `https://www.bible.com/bible/${version}/${address}.${code}`,
  }));
  return {
    date, day, label, references, passages, chapters, edition, requested, providers,
    notice: edition === requested ? undefined :
      `Some verses are missing or numbered differently in ${requested.toUpperCase()}. These passage buttons and external links use KJV. Immersive Bible switches only the affected reading to KJV.`,
  };
}

export type DevotionalPlan = ReturnType<typeof devotionalPlan>;
