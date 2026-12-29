import { bibleBookSections } from "./book-catalog.ts";
import { foldWord, strongsIdForLanguage } from "./strongs-catalog.ts";
import type { StrongsEntry, StrongsLanguage } from "./preview";

export type ScsBookUsage = readonly [book: string, taggedOccurrences: number, linkedVerses: number, chapter: number, verse: string];
export type ScsUsage = Readonly<Record<string, readonly ScsBookUsage[] | undefined>>;

export const scsBooks = bibleBookSections.flatMap(section => section.books.map(book => ({
  id: book.id, name: book.name, testament: section.testament,
})));
export const scsBookNames = new Map<string, string>(scsBooks.map(book => [book.id, book.name]));
export const scsAlphabets = {
  greek: Array.from("ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ"),
  hebrew: Array.from("אבגדהוזחטיכלמנסעפצקרשת"),
};
export const scsLanguages = ["greek", "hebrew"] as const;

export type ScsTerm = StrongsEntry & {
  readonly lemma_unicode: string;
  readonly language: StrongsLanguage;
  readonly searchFields: readonly string[];
  readonly initial: string;
  readonly categories: readonly string[];
  readonly usage: readonly ScsBookUsage[];
};

export type ScsMatch = {
  readonly term: ScsTerm;
  readonly books: readonly ScsBookUsage[];
  readonly tagged: number;
  readonly verses: number;
};

const bookOrder = scsBooks.map(book => book.id);
export const scsProperName = "Proper Name";
const categories = [scsProperName, "Adjective", "Adverb", "Article", "Conjunction", "Interjection", "Noun", "Numeral", "Particle", "Preposition", "Pronoun", "Verb"];

export function makeScsTerms(language: StrongsLanguage, lexical: readonly StrongsEntry[], usage: ScsUsage): ScsTerm[] {
  return lexical.flatMap(entry => {
    const word = entry.lemma_unicode;
    if (!word?.trim()) return [];
    const fields = [word, entry.lemma_translit, entry.definition, entry.kjv_def];
    return [{
      ...entry, language, lemma_unicode: word,
      searchFields: fields.flatMap(field => field ? [foldWord(field)] : []),
      initial: foldWord(word.trim()).charAt(0).toUpperCase(),
      categories: [...new Set(entry.partsOfSpeech?.map(label => categories.find(category => label.includes(category)) ?? label))],
      usage: usage[entry.id] ?? [],
    }];
  });
}

function selections(params: URLSearchParams, key: string, order: readonly string[]) {
  const start = order.indexOf(params.get(key + "-from") ?? "");
  const end = order.indexOf(params.get(key + "-to") ?? "");
  const chosen = new Set(params.getAll(key).filter(item => order.includes(item)));
  if (start >= 0 && end >= 0) {
    for (const item of order.slice(Math.min(start, end), Math.max(start, end) + 1)) chosen.add(item);
  } else {
    const endpoint = order[Math.max(start, end)];
    if (endpoint) chosen.add(endpoint);
  }
  return chosen;
}

function threshold(value: string | null, fallback: number) {
  const amount = Number(value);
  return value && /^\d+$/u.test(value) && Number.isSafeInteger(amount) ? amount : fallback;
}

export function searchScs(terms: readonly ScsTerm[], params: URLSearchParams) {
  const query = (params.get("q") ?? "").trim();
  const idQuery = query.replace(/^([gh])\s+/iu, "$1");
  const isNumber = /^[gh]?\d+$/iu.test(idQuery);
  const matchIds = scsLanguages.map(language => strongsIdForLanguage(idQuery, language));
  const keyword = foldWord(query);
  const language = params.get("language");
  const testament = params.get("testament");
  const selectedPartsOfSpeech = params.has("pos") ? new Set(params.getAll("pos")) : null;
  const excludeNames = selectedPartsOfSpeech !== null && !selectedPartsOfSpeech.has(scsProperName);
  const selectedBooks = selections(params, "book", bookOrder);
  const selectedLetters = {
    greek: selections(params, "greek-letter", scsAlphabets.greek),
    hebrew: selections(params, "hebrew-letter", scsAlphabets.hebrew),
  };
  const letterScope = language === "greek" || language === "hebrew"
    ? selectedLetters[language].size : selectedLetters.greek.size || selectedLetters.hebrew.size;
  const testamentScope = testament === "old" || testament === "new";
  const bookScope = testamentScope || selectedBooks.size > 0;
  const scopedBooks = new Set<string>(scsBooks.filter(book => (!testamentScope || book.testament === testament)
    && (!selectedBooks.size || selectedBooks.has(book.id))).map(book => book.id));
  const min = threshold(params.get("min"), 0);
  const max = threshold(params.get("max"), Infinity);
  const sort = params.get("sort");
  const matches: ScsMatch[] = [];
  for (const term of terms) {
    if ((language === "greek" || language === "hebrew") && term.language !== language) continue;
    if (excludeNames && term.categories.includes(scsProperName)) continue;
    if (selectedPartsOfSpeech && !term.categories.some(category => selectedPartsOfSpeech.has(category))) continue;
    if (letterScope && !selectedLetters[term.language].has(term.initial)) continue;
    if (query && (isNumber ? !matchIds.includes(term.id) : !keyword || !term.searchFields.some(field => field.includes(keyword)))) continue;
    const books = bookScope ? term.usage.filter(([book]) => scopedBooks.has(book)) : term.usage;
    if (bookScope && !books.length) continue;
    let tagged = 0;
    let verses = 0;
    for (const [, occurrences, linked] of books) {
      tagged += occurrences;
      verses += linked;
    }
    if (tagged >= min && tagged <= max) matches.push({ term, books, tagged, verses });
  }
  const sortValue = (match: ScsMatch) => sort === "frequency" ? match.tagged : sort === "books" ? match.books.length : 0;
  return matches.sort((left, right) => sortValue(right) - sortValue(left) || left.term.id.localeCompare(right.term.id, "en"));
}

export function scsExample([book, , , chapter, verse]: ScsBookUsage) {
  return `${scsBookNames.get(book) ?? book} ${chapter}:${verse}`;
}

export function scsCsv(matches: readonly ScsMatch[]) {
  const headers = ["Strong’s ID", "Language", "Headword", "Transliteration", "Parts of speech", "Definition", "Dictionary KJV renderings",
    "KJV tagged occurrences", "Linked verses", "Books", "Example reference"];
  const quote = (value: string | number) => {
    const text = String(value);
    const safe = typeof value === "string" && /^\s*[=+\-@]/u.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const rows = matches.map(({ term, books, tagged, verses }) => [
    term.id, term.language, term.lemma_unicode, term.lemma_translit ?? "", term.partsOfSpeech?.join(", ") ?? "",
    term.definition ?? "", term.kjv_def ?? "", tagged, verses, books.map(([book]) => scsBookNames.get(book) ?? book).join(" | "),
    books[0] ? scsExample(books[0]) : "",
  ]);
  return [headers, ...rows].map(row => row.map(quote).join(",")).join("\r\n");
}
