export type CourseLanguage = "greek" | "hebrew";
export type ProgressScope = "wordsOfJesus" | "newTestament" | "torah" | "oldTestament";
export type VocabularyUnit = {
  number: number;
  stage: "words-of-jesus" | "remaining-new-testament" | "torah" | "remaining-old-testament";
  ids: string[];
};

export type ContextBlank = { reference: string; start: number; end: number; distractors: string[]; text?: string };
type LearnerMeaning = {
  answers: string[];
  prompt?: string;
  cue?: string;
  family?: string;
  formOnly?: boolean;
  examples?: ContextBlank[];
  skip?: string[];
  protect?: string[];
  avoid?: string[];
};
export type GreekMeanings = { revision: string; words: Record<string, LearnerMeaning>; paused: string[] };
type SourceTerm = {
  id: string;
  renderings: [string, number][];
  choiceCandidates: string[];
  contextBlanks?: ContextBlank[];
};

type UsagePin = { path: string; sha256: string };
type ScopeTotals = { entries: number; occurrences: number };
type CourseBase = {
  format: 1;
  revision: string;
  readingRevision: string;
  units: VocabularyUnit[];
  sharedRenderings: Record<string, string[] | undefined>;
  exerciseEvidence: { reviewedOverlaps: string[][] };
};

export type GreekCourse = CourseBase & {
  language?: "greek";
  items: (SourceTerm & { wordsOfJesusOccurrences: number; newTestamentOccurrences: number })[];
  sources: { greekUsage: UsagePin };
  totals: Record<"wordsOfJesus" | "newTestament", ScopeTotals>;
};

export type HebrewCourse = CourseBase & {
  language: "hebrew";
  items: (SourceTerm & { torahOccurrences: number; oldTestamentOccurrences: number })[];
  sources: { hebrewUsage: UsagePin };
  totals: Record<"torah" | "oldTestament", ScopeTotals>;
};

export type VocabularyCourse = GreekCourse | HebrewCourse;

type Lexicon = {
  entries: Readonly<Record<string, {
    readonly lemma_unicode: string | null;
    readonly lemma_translit: string | null;
    readonly definition: string | null;
    readonly kjv_def: string | null;
  } | undefined>>;
  partsOfSpeech?: Readonly<Record<string, readonly string[] | undefined>>;
};

export type VocabularyUsage = Readonly<Record<string, readonly (readonly [string, number, number, number, string])[] | undefined>>;
export type VocabularyTerm = SourceTerm & {
  headword: string;
  learner?: LearnerMeaning;
  paused?: boolean;
  weights: Partial<Record<ProgressScope, number>>;
  transliteration: string | null;
  definition: string;
  clue: string;
  meanings: Set<string>;
  parts: readonly string[];
  books: string[];
};

export type VocabularyModel = ReturnType<typeof buildVocabularyModel>;

type AlphabetBase = {
  pronunciation: { convention: string; note: string; source: { title: string; url: string } };
  notes: string[];
};
export type GreekAlphabetGuide = AlphabetBase & {
  language: "greek";
  letters: { uppercase: string; lowercase: string; alternateLowercase?: string[]; name: string;
    transliteration: string; alternateTransliterations?: string[]; sound: string }[];
};
export type HebrewAlphabetGuide = AlphabetBase & {
  language: "hebrew";
  letters: { form: string; final?: string; name: string; transliteration: string; sound: string }[];
  vowels: { form: string; name: string; sound: string }[];
};
export type AlphabetGuide = GreekAlphabetGuide | HebrewAlphabetGuide;

export const courseDisplay = {
  greek: { name: "Greek", lang: "grc", dir: "ltr" },
  hebrew: { name: "Hebrew", lang: "he", dir: "rtl" },
} as const;

const tidy = (text: string) => text.trim().replace(/\s+/gu, " ");
const meaningKey = (text: string) => tidy(text.normalize("NFC").toLowerCase().replace(/[’‘]/gu, "'")
  .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ""));
const greekKey = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ς/gu, "σ");
const hebrewKey = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "");

function definitionClue(definition: string) {
  const first = tidy(definition).split(";")[0]?.replace(/\([^)]*$/u, "").replace(/[,.: ]+$/u, "") ?? "";
  return first.length > 115 ? "" : first;
}

export function buildVocabularyModel(course: VocabularyCourse, dictionary: Lexicon, usage: VocabularyUsage,
  greek?: GreekMeanings) {
  const language = course.language ?? "greek";
  if (greek && (language !== "greek" || course.revision !== greek.revision)) throw new Error("Greek meaning revision mismatch");
  const terms = new Map<string, VocabularyTerm>();
  const parts = new Set<string>();
  for (const item of course.items) {
    const entry = dictionary.entries[item.id];
    if (!entry?.lemma_unicode || terms.has(item.id)) throw new Error("Vocabulary course and dictionary do not agree");
    const definition = tidy(entry.definition ?? "");
    const kjv = (entry.kjv_def ?? "").replace(/^:--/u, "");
    const learner = greek?.words[item.id];
    const paused = greek?.paused.includes(item.id);
    const original = item.choiceCandidates.find(phrase => phrase.length > 1) ?? (language === "greek" ? definitionClue(definition) : "");
    const clue = paused ? "" : learner?.answers[0] ?? learner?.family ?? original;
    const meanings = new Set([
      ...item.renderings.map(([phrase]) => phrase), ...item.choiceCandidates, original,
      ...(learner?.answers ?? []), ...(learner?.protect ?? []),
      ...kjv.split(",").filter(phrase => /^[\p{L} '’.-]+$/u.test(phrase.trim())),
    ].map(meaningKey).filter(Boolean));
    const labels = dictionary.partsOfSpeech?.[item.id] ?? [];
    labels.forEach(label => parts.add(label));
    const weights: VocabularyTerm["weights"] = "torahOccurrences" in item
      ? { torah: item.torahOccurrences, oldTestament: item.oldTestamentOccurrences }
      : { wordsOfJesus: item.wordsOfJesusOccurrences, newTestament: item.newTestamentOccurrences };
    terms.set(item.id, {
      ...item, headword: entry.lemma_unicode.normalize("NFC"), weights, transliteration: entry.lemma_translit,
      definition: language === "hebrew" ? kjv.trim() || definition : definition || kjv.trim(),
      clue, meanings, parts: labels, learner, paused,
      books: (usage[item.id] ?? []).map(([book]) => book),
    });
  }
  const order = course.units.flatMap(unit => unit.ids);
  if (order.length !== terms.size || new Set(order).size !== terms.size || order.some(id => !terms.has(id))) {
    throw new Error("Vocabulary course units are incomplete");
  }
  const overlaps = new Map<string, Set<string>>();
  function exclude(id: string, other: string) {
    const related = overlaps.get(id) ?? new Set<string>();
    related.add(other);
    overlaps.set(id, related);
  }
  for (const group of course.exerciseEvidence.reviewedOverlaps) {
    for (const id of group) for (const other of group) if (other !== id) exclude(id, other);
  }
  // The snapshot stores each pair once. Both question directions must respect it.
  for (const [id, entry] of Object.entries(greek?.words ?? {})) {
    if (!terms.has(id) || (!entry.answers.length && !entry.family && !terms.get(id)?.paused)) {
      throw new Error("Unrecognized Greek learner entry");
    }
    for (const other of entry.avoid ?? []) {
      exclude(id, other);
      exclude(other, id);
    }
  }
  return { course, language, headwordKey: language === "hebrew" ? hebrewKey : greekKey,
    terms, order, overlaps, parts: [...parts].sort() };
}

export function wordPrompt(term: VocabularyTerm) {
  const word = term.learner?.prompt ?? term.headword;
  return term.learner?.cue ? word + " (" + term.learner.cue + ")" : word;
}

export function studyMeaning(term: VocabularyTerm) {
  return term.learner?.answers.join(" · ") || term.clue;
}

function plausibleAnswer(model: VocabularyModel, term: VocabularyTerm, other: VocabularyTerm) {
  return (term.learner?.answers ?? [term.clue]).some(text => {
    const key = meaningKey(text);
    return !key || other.meanings.has(key) || model.course.sharedRenderings[key]?.includes(other.id);
  });
}

function conflicts(model: VocabularyModel, left: VocabularyTerm, right: VocabularyTerm) {
  if (left.id === right.id || !left.clue || !right.clue
    || model.headwordKey(left.headword) === model.headwordKey(right.headword)
    || model.headwordKey(left.learner?.prompt ?? left.headword) === model.headwordKey(right.learner?.prompt ?? right.headword)
    || model.overlaps.get(left.id)?.has(right.id)) return true;
  return plausibleAnswer(model, left, right) || plausibleAnswer(model, right, left);
}

export function canScoreVocabularyWord(model: VocabularyModel, term: VocabularyTerm) {
  if (term.paused) return false;
  if (term.learner?.family) return !!term.learner.examples?.length;
  return !!term.contextBlanks?.length || !!term.clue
    && model.order.some(id => !conflicts(model, term, model.terms.get(id)!));
}

type MeaningQuestion = { kind: "choice" | "reverse"; id: string; optionIds: string[]; answer?: string };
type ReviewedBlank = { kind: "blank"; id: string; optionIds: string[]; blank: ContextBlank; fallback?: MeaningQuestion };
export type LinkedContext = { kind: "context"; id: string; sample: number; fallback: MeaningQuestion };
export type Exercise = MeaningQuestion | ReviewedBlank | LinkedContext
  | { kind: "match"; ids: string[]; optionIds: string[] };

function rotate<T>(items: T[], salt: number) {
  const at = Math.abs(salt) % (items.length || 1);
  return [...items.slice(at), ...items.slice(0, at)];
}

function choice(model: VocabularyModel, term: VocabularyTerm, nearby: readonly string[], salt: number,
  poolOnly = false, attempt = 0): MeaningQuestion | null {
  if (!term.clue || term.learner?.family) return null;
  const chosen = [term];
  function collect(ids: readonly string[]) {
    for (const id of ids) {
      const other = model.terms.get(id);
      if (other && !other.learner?.family && chosen.every(prior => !conflicts(model, prior, other))) chosen.push(other);
      if (chosen.length >= 4) break;
    }
  }
  collect(practiceSample(nearby, salt, nearby.length));
  if (!poolOnly && chosen.length < 4) collect(rotate(model.order, Number(term.id.slice(1)) * 17 + salt * 41));
  if (chosen.length < 2) return null;
  const answers = term.learner?.answers;
  return { kind: "choice", id: term.id, ...(answers?.length ? { answer: answers[attempt % answers.length] } : {}),
    optionIds: practiceSample(chosen.map(item => item.id), Math.imul(salt, 31) + Number(term.id.slice(1)), chosen.length) };
}

// Use only the screened distractors for each pilot occurrence. Prefer the learner's
// own pool, even when that means offering fewer choices.
function screenedBlank(model: VocabularyModel, term: VocabularyTerm, pool: readonly string[], sample: number, salt: number,
  allowOutsidePool: boolean): ReviewedBlank | null {
  const examples = term.learner?.examples;
  if (!examples?.length) return null;
  for (const blank of rotate(examples, sample)) {
    const options = [term];
    for (const id of blank.distractors) {
      const other = model.terms.get(id);
      if (other && (allowOutsidePool || pool.includes(id)) && options.every(prior => !conflicts(model, prior, other))) {
        options.push(other);
      }
    }
    if (options.length > 1) return { kind: "blank", id: term.id, blank,
      optionIds: practiceSample(options.map(item => item.id), salt, options.length) };
  }
  return null;
}

export function buildPracticeQuestion(model: VocabularyModel, id: string, pool: readonly string[], attempt: number, salt: number,
  guided = false): MeaningQuestion | LinkedContext | ReviewedBlank | null {
  const term = model.terms.get(id);
  if (!term || term.paused) return null;
  if (term.learner?.family) {
    return screenedBlank(model, term, pool, attempt, salt, false)
      ?? (guided ? screenedBlank(model, term, pool, attempt, salt, true) : null);
  }
  const cue = choice(model, term, pool, salt, true, attempt)
    ?? (guided && term.learner ? choice(model, term, pool, salt, false, attempt) : null);
  if (!cue) return null;
  // Show the learner meaning before testing recognition in a KJV passage.
  // Stagger the next two formats so a new round doesn't start with ten blanks.
  const number = Number(id.slice(1));
  const turn = attempt % 3;
  const position = term.learner ? (number % 2 ? [1, 0, 2] : [1, 2, 0])[turn] : (number + attempt) % 3;
  if (position === 0 && term.learner?.examples) {
    const blank = screenedBlank(model, term, pool, Math.floor(attempt / 3), salt, false);
    return blank ? { ...blank, fallback: cue } : cue;
  }
  if (position === 0 && term.renderings.length && !term.learner?.formOnly) {
    return { kind: "context", id, sample: Math.floor(attempt / 3), fallback: { ...cue, kind: "reverse" } };
  }
  return position === 2 ? { ...cue, kind: "reverse" } : cue;
}

export function getLinkedBlank(model: VocabularyModel, question: LinkedContext, text: string,
  spans: readonly { start: number; end: number; ids: readonly string[] }[]) {
  const term = model.terms.get(question.id)!;
  const renderings = new Set(term.renderings.map(([phrase]) => meaningKey(phrase)));
  for (const { start, end, ids } of spans) {
    if (ids.length !== 1 || ids[0] !== term.id) continue;
    const phrase = meaningKey(text.slice(start, end));
    if (!renderings.has(phrase)) continue;
    const optionIds = question.fallback.optionIds.filter(id => id === term.id ||
      !model.terms.get(id)?.meanings.has(phrase) && !model.course.sharedRenderings[phrase]?.includes(id));
    if (optionIds.length >= 2) return { start, end, optionIds };
  }
  return null;
}

export function buildExercises(model: VocabularyModel, ids: string[], salt = 0, multipleChoiceOnly = false,
  practicePool?: readonly string[]) {
  const terms = [...new Set(ids)].flatMap(id => {
    const term = model.terms.get(id);
    return term ? [term] : [];
  });
  const exercises: Exercise[] = [];
  const used = new Set<string>();
  if (!multipleChoiceOnly) {
    const group: VocabularyTerm[] = [];
    for (const term of terms) {
      if ((term.learner ? term.learner.answers.length && !term.learner.cue : term.choiceCandidates.includes(term.clue))
          && !term.contextBlanks?.length && !term.paused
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
    if (practicePool) {
      const exercise = buildPracticeQuestion(model, term.id, practicePool, Math.abs(salt + index), salt + index);
      if (exercise) exercises.push(exercise);
      else studyOnly.push(term.id);
      continue;
    }
    if (term.learner?.family) {
      const blank = screenedBlank(model, term, ids, salt, salt + index, true);
      if (blank) exercises.push(blank);
      else studyOnly.push(term.id);
      continue;
    }
    const context = multipleChoiceOnly || term.learner || term.paused ? undefined : term.contextBlanks?.[0];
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

export type PracticePool = "current-and-learned" | "current" | "learned" | "first-thousand" | "words-of-jesus" | "new-testament" | "torah" | "old-testament";

export function filterPractice(model: VocabularyModel, pool: PracticePool, current: readonly string[],
  learned: ReadonlySet<string>, book: string, part: string) {
  const ids = new Set(current);
  return model.order.filter(id => {
    const term = model.terms.get(id);
    if (!term || term.paused || book && !term.books.includes(book) || part && !term.parts.includes(part)) return false;
    switch (pool) {
      case "current-and-learned": return ids.has(id) || learned.has(id);
      case "current": return ids.has(id);
      case "learned": return learned.has(id);
      case "first-thousand": return !!term.learner;
      case "words-of-jesus": return !!term.weights.wordsOfJesus;
      case "torah": return !!term.weights.torah && (!book || ["GEN", "EXO", "LEV", "NUM", "DEU"].includes(book));
      case "new-testament": return !!term.weights.newTestament;
      case "old-testament": return !!term.weights.oldTestament;
    }
  });
}

export function practiceSample(ids: readonly string[], salt: number, count = 10) {
  const sample = [...ids];
  let state = salt >>> 0;
  for (let index = sample.length - 1; index > 0; index--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const other = state % (index + 1);
    [sample[index], sample[other]] = [sample[other]!, sample[index]!];
  }
  return sample.slice(0, count);
}
