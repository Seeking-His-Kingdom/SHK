import bibleInAYear from "../../data/bible-in-a-year.v1.json" with { type: "json" };
import kjvChapterLengths from "../../data/kjv-chapter-lengths.v1.json" with { type: "json" };
import { parsePassageReference, type PassageReference } from "./preview-references.ts";
import { nativeReferences, verifiedSplitEdition } from "./split-verse-pairs.ts";
import index from "../../../staging-assets/scripture/index.json" with { type: "json" };
import type { DailyEdition } from "./daily-edition.ts";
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

// One reader session and its outbound links must cover the same whole reading.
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

export function devotionalPlan(date: string, requested: DailyEdition = "kjv") {
  const key = date.slice(5);
  const plan = planByDate[key];
  if (!plan && key !== "02-29") throw new Error("Missing Bible in a Year reading for " + key);
  const references = (plan?.passages ?? []).map(ref => kjvReferences[ref] ?? ref);
  const passages = references.map(ref => {
    const passage = parsePassageReference(ref, names);
    if (!passage?.verse) throw new Error("Invalid devotional reading " + ref);
    return passage;
  });
  const ranges = passages.flatMap(chapterLinks);
  const edition = coversPlan(requested, ranges) ? requested : "kjv";
  const providers = devotionalProviders(edition);
  const { version, code } = providers.youVersion;
  const chapters = ranges.map(({ reference, address }) => ({
    reference, youVersion: `https://www.bible.com/bible/${version}/${address}.${code}`,
  }));
  return {
    date, day: plan?.day, references, passages, chapters, edition, requested, providers,
    notice: edition === requested ? undefined :
      `Some verses are missing or numbered differently in ${requested.toUpperCase()}. This devotional opens in KJV to keep the full reading together.`,
    label: new Date(date).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" }),
  };
}

export type DevotionalPlan = ReturnType<typeof devotionalPlan>;
