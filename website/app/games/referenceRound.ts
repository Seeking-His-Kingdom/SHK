import data from "./nameReferences.json" with { type: "json" };
import { bibleBookSections } from "../shared/scripture/book-catalog.ts";
import { shuffle } from "./bookOrder.ts";

export const canon = bibleBookSections.flatMap(section => section.books.map(({ id, name }) =>
  ({ id, name, testament: section.testament })));

const rows: { rank: number; name: string; distribution: Partial<Record<string, (number | string)[]>> }[] = data;

// Read the books in catalog order, even if the input is repacked or reordered.
export const profiles = rows.map(({ rank, name, distribution }) => {
  const books = canon.flatMap(({ id, name: title }, index) => {
    const hit = distribution[id];
    if (!hit) return [];
    const [count, verse] = hit;
    if (typeof count !== "number" || typeof verse !== "string") throw Error("Invalid index for " + name);
    return [{ id, index, title, count, source: title + " " + verse }];
  });
  return { rank, name, books, total: books.reduce((sum, b) => sum + b.count, 0) };
});

export type Profile = (typeof profiles)[number];
export type Limit = 25 | 50 | 100;

function distributionPool(limit: Limit) {
  return profiles.filter(row => row.rank <= limit && row.books.length >= 3);
}

export function typedName(value: string, limit: Limit) {
  const key = value.trim().toLowerCase();
  return distributionPool(limit).find(p => p.name.toLowerCase() === key)?.name;
}

export function distributionQuestions(limit: Limit, length: number) {
  const pool = distributionPool(limit);
  return shuffle(pool).slice(0, length).map(answer => {
    const others = shuffle(pool.filter(row => row !== answer)).slice(0, 3);
    return { answer, choices: shuffle([answer, ...others]).map(row => row.name) };
  });
}

export function peakBooks(profile: Profile) {
  const peak = Math.max(...profile.books.map(b => b.count));
  return profile.books.filter(b => b.count === peak);
}

// Even the small charts must be distinguishable. Each candidate has a
// different set of active books and no shared highest bar with the others.
export function patternQuestions(limit: Limit, length: number) {
  const pool = distributionPool(limit);
  return shuffle(pool).slice(0, length).map(answer => {
    const patterns = [answer];
    const peaks = new Set(peakBooks(answer).map(b => b.id));
    const footprint = (p: Profile) => p.books.map(b => b.id).join(".");
    const seen = new Set([footprint(answer)]);
    for (const candidate of shuffle(pool)) {
      const highest = peakBooks(candidate);
      if (seen.has(footprint(candidate)) || highest.some(b => peaks.has(b.id))) continue;
      patterns.push(candidate);
      seen.add(footprint(candidate));
      for (const b of highest) peaks.add(b.id);
      if (patterns.length === 3) break;
    }
    return { answer, patterns: shuffle(patterns) };
  });
}

export type TimelineMode = "First appearance" | "Most mentions";

function targets(profile: Profile, mode: TimelineMode) {
  return mode === "Most mentions" ? peakBooks(profile) : [profile.books[0]!];
}


// Draw one name from each target book before taking a second from any book.
// Otherwise Genesis alone can dominate a short round.
export function timelineQuestions(limit: Limit, length: number, mode: TimelineMode = "First appearance") {
  const groups = new Map<number, Profile[]>();
  for (const profile of shuffle(profiles.filter(p => p.rank <= limit))) {
    const start = targets(profile, mode)[0]!.index;
    if (!groups.has(start)) groups.set(start, []);
    groups.get(start)!.push(profile);
  }
  const questions: { answer: Profile }[] = [];
  while (groups.size && questions.length < length) {
    for (const [book, candidates] of shuffle([...groups])) {
      questions.push({ answer: candidates.pop()! });
      if (!candidates.length) groups.delete(book);
      if (questions.length === length) break;
    }
  }
  return questions;
}

export function placement(guess: number, profile: Profile, mode: TimelineMode = "First appearance") {
  const answers = targets(profile, mode);
  const target = answers.reduce((nearest, b) =>
    Math.abs(b.index - guess) < Math.abs(nearest.index - guess) ? b : nearest);
  const difference = target.index - guess;
  const distance = Math.abs(difference);
  const points = distance === 0 ? 3 : distance === 1 ? 2 : distance <= 3 ? 1 : 0;
  return { target, answers, distance, points, direction: difference < 0 ? "earlier" : difference > 0 ? "later" : "exact" };
}
