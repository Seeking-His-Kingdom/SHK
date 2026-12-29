export type GreekUnit = {
  number: number;
  stage: "words-of-jesus" | "remaining-new-testament";
  ids: string[];
};

export type ContextBlank = { reference: string; start: number; end: number; distractors: string[] };
type SourceTerm = {
  id: string;
  wordsOfJesusOccurrences: number;
  newTestamentOccurrences: number;
  renderings: [string, number][];
  choiceCandidates: string[];
  contextBlanks?: ContextBlank[];
};

export type GreekCourse = {
  format: 1;
  revision: string;
  readingRevision: string;
  units: GreekUnit[];
  items: SourceTerm[];
  sources: { greekUsage: { path: string; sha256: string } };
  totals: Record<"wordsOfJesus" | "newTestament", { entries: number; occurrences: number }>;
  sharedRenderings: Record<string, string[] | undefined>;
  exerciseEvidence: { reviewedOverlaps: string[][] };
};

type Lexicon = {
  entries: Readonly<Record<string, {
    readonly lemma_unicode: string | null;
    readonly lemma_translit: string | null;
    readonly definition: string | null;
    readonly kjv_def: string | null;
  } | undefined>>;
  partsOfSpeech?: Readonly<Record<string, readonly string[] | undefined>>;
};

export type GreekUsage = Readonly<Record<string, readonly (readonly [string, number, number, number, string])[] | undefined>>;
export type GreekTerm = SourceTerm & {
  greek: string;
  transliteration: string | null;
  definition: string;
  clue: string;
  meanings: Set<string>;
  parts: readonly string[];
  books: string[];
};

export type VocabularyModel = ReturnType<typeof buildVocabularyModel>;

export type AlphabetGuide = {
  pronunciation: { convention: string; note: string; source: { title: string; url: string } };
  letters: { uppercase: string; lowercase: string; alternateLowercase?: string[]; name: string;
    transliteration: string; alternateTransliterations?: string[]; sound: string }[];
  notes: string[];
};

const tidy = (text: string) => text.trim().replace(/\s+/gu, " ");
const meaningKey = (text: string) => tidy(text.normalize("NFC").toLowerCase().replace(/[’‘]/gu, "'")
  .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ""));
const greekKey = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ς/gu, "σ");

function definitionClue(definition: string) {
  const first = tidy(definition).split(";")[0]?.replace(/\([^)]*$/u, "").replace(/[,.: ]+$/u, "") ?? "";
  return first.length > 115 ? "" : first;
}

export function buildVocabularyModel(course: GreekCourse, dictionary: Lexicon, usage: GreekUsage) {
  const terms = new Map<string, GreekTerm>();
  const parts = new Set<string>();
  for (const item of course.items) {
    const entry = dictionary.entries[item.id];
    if (!entry?.lemma_unicode || terms.has(item.id)) throw new Error("Greek course and dictionary do not agree");
    const definition = tidy(entry.definition ?? "");
    const kjv = (entry.kjv_def ?? "").replace(/^:--/u, "");
    const clue = item.choiceCandidates.find(phrase => phrase.length > 1) ?? definitionClue(definition);
    const meanings = new Set([
      ...item.renderings.map(([phrase]) => phrase), ...item.choiceCandidates, clue,
      ...kjv.split(",").filter(phrase => /^[\p{L} '’.-]+$/u.test(phrase.trim())),
    ].map(meaningKey).filter(Boolean));
    const labels = dictionary.partsOfSpeech?.[item.id] ?? [];
    labels.forEach(label => parts.add(label));
    terms.set(item.id, {
      ...item, greek: entry.lemma_unicode.normalize("NFC"), transliteration: entry.lemma_translit,
      definition: definition || kjv.trim(), clue, meanings, parts: labels,
      books: (usage[item.id] ?? []).map(([book]) => book),
    });
  }
  const order = course.units.flatMap(unit => unit.ids);
  if (order.length !== terms.size || new Set(order).size !== terms.size || order.some(id => !terms.has(id))) {
    throw new Error("Greek course units are incomplete");
  }
  const overlaps = new Map<string, Set<string>>();
  for (const group of course.exerciseEvidence.reviewedOverlaps) {
    for (const id of group) {
      const related = overlaps.get(id) ?? new Set<string>();
      group.filter(other => other !== id).forEach(other => related.add(other));
      overlaps.set(id, related);
    }
  }
  return { course, terms, order, overlaps, parts: [...parts].sort() };
}

function conflicts(model: VocabularyModel, left: GreekTerm, right: GreekTerm) {
  if (left.id === right.id || greekKey(left.greek) === greekKey(right.greek) || model.overlaps.get(left.id)?.has(right.id)) return true;
  const a = meaningKey(left.clue), b = meaningKey(right.clue);
  return !a || !b || a === b || left.meanings.has(b) || right.meanings.has(a)
    || !!model.course.sharedRenderings[a]?.includes(right.id) || !!model.course.sharedRenderings[b]?.includes(left.id);
}

export type Exercise =
  | { kind: "choice"; id: string; optionIds: string[] }
  | { kind: "blank"; id: string; optionIds: string[]; blank: ContextBlank }
  | { kind: "match"; ids: string[]; optionIds: string[] };

function rotate<T>(items: T[], salt: number) {
  const at = Math.abs(salt) % (items.length || 1);
  return [...items.slice(at), ...items.slice(0, at)];
}

function choice(model: VocabularyModel, term: GreekTerm, nearby: string[], salt: number): Exercise | null {
  if (!term.clue) return null;
  const chosen = [term];
  const fallback = rotate(model.order, Number(term.id.slice(1)) * 17 + salt * 41);
  for (const id of [...rotate(nearby, salt), ...fallback]) {
    const other = model.terms.get(id);
    if (other && chosen.every(prior => !conflicts(model, prior, other))) chosen.push(other);
    if (chosen.length >= 4) break;
  }
  if (chosen.length < 2) return null;
  return { kind: "choice", id: term.id,
    optionIds: rotate(chosen.map(item => item.id), Number(term.id.slice(1)) + salt) };
}

export function buildExercises(model: VocabularyModel, ids: string[], salt = 0, multipleChoiceOnly = false) {
  const terms = [...new Set(ids)].flatMap(id => {
    const term = model.terms.get(id);
    return term ? [term] : [];
  });
  const exercises: Exercise[] = [];
  const used = new Set<string>();
  if (!multipleChoiceOnly) {
    const group: GreekTerm[] = [];
    for (const term of terms) {
      if (term.choiceCandidates.includes(term.clue) && !term.contextBlanks?.length
          && group.every(other => !conflicts(model, term, other))) group.push(term);
      if (group.length === 4) break;
    }
    if (group.length >= 3) {
      const pairs = group.map(term => term.id);
      exercises.push({ kind: "match", ids: pairs, optionIds: rotate(pairs, 1 + salt % (pairs.length - 1)) });
      pairs.forEach(id => used.add(id));
    }
  }
  const studyOnly: string[] = [];
  for (const [index, term] of terms.entries()) {
    if (used.has(term.id)) continue;
    const context = multipleChoiceOnly ? undefined : term.contextBlanks?.[0];
    if (context) {
      exercises.push({ kind: "blank", id: term.id, blank: context,
        optionIds: rotate([term.id, ...context.distractors], index + salt + 1) });
    } else {
      const exercise = choice(model, term, ids, index + salt);
      if (exercise) exercises.push(exercise);
      else studyOnly.push(term.id);
    }
  }
  return { exercises, studyOnly };
}

export const batchSize = 10;

export type PracticePool = "current-and-learned" | "current" | "learned" | "words-of-jesus" | "new-testament";

export function filterPractice(model: VocabularyModel, pool: PracticePool, current: readonly string[],
  learned: ReadonlySet<string>, book: string, part: string) {
  const ids = new Set(current);
  return model.order.filter(id => {
    const term = model.terms.get(id);
    if (!term || book && !term.books.includes(book) || part && !term.parts.includes(part)) return false;
    switch (pool) {
      case "current-and-learned": return ids.has(id) || learned.has(id);
      case "current": return ids.has(id);
      case "learned": return learned.has(id);
      case "words-of-jesus": return term.wordsOfJesusOccurrences > 0;
      case "new-testament": return true;
    }
  });
}

export function practiceSample(ids: string[], salt: number, count = 10) {
  const sample = [...ids];
  let state = salt >>> 0;
  for (let index = sample.length - 1; index > 0; index--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const other = state % (index + 1);
    [sample[index], sample[other]] = [sample[other]!, sample[index]!];
  }
  return sample.slice(0, count);
}
