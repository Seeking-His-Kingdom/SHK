import { batchSize, courseDisplay, type ProgressScope, type VocabularyCourse,
  type VocabularyUnit, type VocabularyModel } from "./greek-learning-course.ts";

export const day = 24 * 60 * 60 * 1000;
const intervals = [1, 3, 7, 14] as const;

export type WordReview = {
  introducedAt: number;
  dueAt: number;
  lastReviewAt: number | null;
  learnedAt: number | null;
  firstAttempts: number;
  correct: number;
  interval: number;
};

export type VocabularyProgress = {
  format: 1;
  courseRevision: string;
  unit: number;
  batch: number;
  completed: number[];
  words: Record<string, WordReview | undefined>;
};

export function initialProgress(course: VocabularyCourse): VocabularyProgress {
  return { format: 1, courseRevision: course.revision, unit: 1, batch: 0, completed: [], words: {} };
}

const count = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const date = (value: unknown): value is number => count(value) && value <= 8_640_000_000_000_000;
const optionalDate = (value: unknown) => value === null || date(value);
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

function isReview(value: unknown): value is WordReview {
  return isRecord(value) && date(value.introducedAt) && date(value.dueAt) && value.dueAt >= value.introducedAt
    && optionalDate(value.lastReviewAt) && optionalDate(value.learnedAt)
    && count(value.firstAttempts) && count(value.correct) && value.correct <= value.firstAttempts
    && count(value.interval) && value.interval < intervals.length
    && (value.lastReviewAt === null || Number(value.lastReviewAt) >= value.introducedAt)
    && (value.learnedAt === null || Number(value.learnedAt) >= value.introducedAt + day);
}

export function parseProgress(raw: string, model: VocabularyModel): VocabularyProgress {
  const { name } = courseDisplay[model.language];
  const value: unknown = JSON.parse(raw);
  if (!isRecord(value) || value.format !== 1 || value.courseRevision !== model.course.revision
      || !count(value.unit) || !count(value.batch) || !Array.isArray(value.completed) || !isRecord(value.words)) {
    throw new Error("Choose a " + name + " vocabulary progress file for this course version.");
  }
  const unit = model.course.units[value.unit - 1];
  if (!unit || value.batch >= Math.ceil(unit.ids.length / batchSize)
      || value.completed.some(number => !count(number) || !model.course.units[number - 1])
      || Object.entries(value.words).some(([id, word]) => !model.terms.has(id) || !isReview(word))) {
    throw new Error("This " + name + " vocabulary progress file is incomplete or damaged.");
  }
  return { format: 1, courseRevision: model.course.revision, unit: value.unit, batch: value.batch,
    completed: [...new Set(value.completed as number[])], words: value.words as VocabularyProgress["words"] };
}

export function setStartingUnit(progress: VocabularyProgress, unit: number): VocabularyProgress {
  return { ...progress, unit, batch: 0 };
}

export function introduce(progress: VocabularyProgress, ids: string[], now: number, immediate = false): VocabularyProgress {
  const words = { ...progress.words };
  for (const id of ids) {
    words[id] ??= { introducedAt: now, dueAt: now + (immediate ? 0 : day), lastReviewAt: null,
      learnedAt: null, firstAttempts: 0, correct: 0, interval: 0 };
  }
  return { ...progress, words };
}

export function finishBatch(progress: VocabularyProgress, unit: VocabularyUnit, course: VocabularyCourse): VocabularyProgress {
  if ((progress.batch + 1) * batchSize < unit.ids.length) return { ...progress, batch: progress.batch + 1 };
  return { ...progress, unit: Math.min(course.units.length, unit.number + 1), batch: 0,
    completed: [...new Set([...progress.completed, unit.number])] };
}

export function dueWords(progress: VocabularyProgress, now: number) {
  return Object.entries(progress.words).flatMap(([id, word]) => word && word.dueAt <= now ? [{ id, dueAt: word.dueAt }] : [])
    .sort((a, b) => a.dueAt - b.dueAt || a.id.localeCompare(b.id, "en")).map(({ id }) => id);
}

export function deferStudyReferences(progress: VocabularyProgress, ids: string[], now: number): VocabularyProgress {
  const words = { ...progress.words };
  for (const id of ids) {
    const word = words[id];
    if (word && word.dueAt <= now) words[id] = { ...word, dueAt: now + day };
  }
  return { ...progress, words };
}

export function recordFirstReview(progress: VocabularyProgress, id: string, correct: boolean, now: number): VocabularyProgress {
  const word = progress.words[id];
  if (!word || word.dueAt > now) return progress;
  const retained = correct && now >= word.introducedAt + day;
  const interval = retained ? Math.min(word.interval + 1, intervals.length - 1) : 0;
  return { ...progress, words: { ...progress.words, [id]: {
    ...word, lastReviewAt: now, dueAt: now + intervals[interval]! * day, interval,
    learnedAt: word.learnedAt ?? (retained ? now : null), firstAttempts: word.firstAttempts + 1,
    correct: word.correct + Number(correct),
  } } };
}

export function progressSummary(model: VocabularyModel, progress: VocabularyProgress, scope: ProgressScope) {
  const totals: Partial<Record<ProgressScope, { entries: number; occurrences: number }>> = model.course.totals;
  const baseline = totals[scope];
  if (!baseline) throw new Error("Progress scope does not belong to this vocabulary course");
  let words = 0, occurrences = 0, attempts = 0, correct = 0;
  for (const [id, record] of Object.entries(progress.words)) {
    const term = model.terms.get(id);
    if (!term || !record) continue;
    const weight = term.weights[scope];
    if (!weight) continue;
    attempts += record.firstAttempts;
    correct += record.correct;
    if (record.learnedAt !== null) { words++; occurrences += weight; }
  }
  return { words, total: baseline.entries, coverage: occurrences / baseline.occurrences, attempts, correct };
}
