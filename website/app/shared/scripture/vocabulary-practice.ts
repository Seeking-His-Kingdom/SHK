import { batchSize, canScoreVocabularyWord, type ProgressScope, type VocabularyModel } from "./greek-learning-course.ts";
import { day, parseProgress } from "./greek-learning-progress.ts";

const poolSize = 20;
const studyRoundSize = 10;
const mastery = 90;
const returnScore = 85;

type WordProgress = {
  attempts: number;
  correct: number;
  recent: boolean[];
  // Older saves only tracked study answers. Review history is for display only.
  reviewRecent?: boolean[];
  reviewScore: number | null;
  lastReviewed: number | null;
  reviewMisses: number;
};

type Round = { ids: string[]; answers: Record<string, boolean | undefined> };
export type StudyRound = Round & { serial: number };
export type DailyReview = Round & { date: number };

type DailyChanges = {
  missedDays: number;
  learned: string[];
  returned: string[];
  lapsed: string[];
  studyAnswered: number;
  studyCorrect: number;
  studyResults: Record<string, { answered: number; correct: number }>;
  checkedIn: boolean;
};

export type PracticeProgress = {
  format: 2;
  courseRevision: string;
  date: number;
  nextIndex: number;
  words: Record<string, WordProgress | undefined>;
  study: string[];
  waiting: string[];
  serial: number;
  round: StudyRound | null;
  daily: DailyReview | null;
  changes: DailyChanges;
};

type StoredPractice = Omit<PracticeProgress, "changes"> & {
  changes: Omit<DailyChanges, "studyAnswered" | "studyCorrect" | "studyResults" | "checkedIn">
    & Partial<Pick<DailyChanges, "studyAnswered" | "studyCorrect" | "studyResults" | "checkedIn">>;
};

export type PracticeCourse = ReturnType<typeof practiceCourse>;

export function practiceCourse(model: VocabularyModel) {
  // Keep the released roster for coverage and import validation. A temporary
  // teaching hold only changes which questions can be scheduled right now.
  const paused = new Set(model.order.filter(id => model.terms.get(id)?.paused));
  const scorable = new Set(model.order.filter(id => paused.has(id) || canScoreVocabularyWord(model, model.terms.get(id)!)));
  return { model, scorable, paused, references: model.order.filter(id => !scorable.has(id)) };
}

export function localVocabularyDay(now: number) {
  const local = new Date(now);
  return Date.UTC(local.getFullYear(), local.getMonth(), local.getDate()) / day;
}

const emptyChanges = (): DailyChanges => ({
  missedDays: 0, learned: [], returned: [], lapsed: [], studyAnswered: 0, studyCorrect: 0, studyResults: {}, checkedIn: false,
});
const newWord = (): WordProgress => ({ attempts: 0, correct: 0, recent: [], reviewScore: null, lastReviewed: null, reviewMisses: 0 });

function fillStudy(course: PracticeCourse, progress: PracticeProgress) {
  if (progress.study.length >= poolSize) return progress;
  const study = [...progress.study];
  const waiting = progress.waiting.slice(poolSize - study.length);
  study.push(...progress.waiting.slice(0, poolSize - study.length));

  const { order } = course.model;
  const occupied = new Set([...study, ...waiting, ...Object.keys(progress.words)]);
  let nextIndex = progress.nextIndex;
  for (let visited = 0; visited < order.length && study.length < poolSize; visited++) {
    const id = order[nextIndex]!;
    nextIndex = (nextIndex + 1) % order.length;
    if (!course.scorable.has(id) || course.paused.has(id) || occupied.has(id)) continue;
    study.push(id);
    occupied.add(id);
  }
  if (study.length === progress.study.length && nextIndex === progress.nextIndex) return progress;
  return { ...progress, study, waiting, nextIndex };
}

export function initialPractice(course: PracticeCourse, date: number, nextIndex = 0, priority: string[] = []): PracticeProgress {
  return fillStudy(course, {
    format: 2, courseRevision: course.model.course.revision, date, nextIndex, words: {}, study: [],
    waiting: [...new Set(priority.filter(id => course.scorable.has(id) && !course.paused.has(id)))],
    serial: 0, round: null, daily: null, changes: emptyChanges(),
  });
}

export function practiceReviewIds(course: PracticeCourse, progress: PracticeProgress) {
  return Object.keys(progress.words).filter(id => progress.words[id]?.reviewScore != null && course.scorable.has(id) && !course.paused.has(id));
}

export function remainingInRound(round: Round) {
  return round.ids.find(id => !Object.hasOwn(round.answers, id));
}

export function dailyReviewTarget(course: PracticeCourse, progress: PracticeProgress) {
  return progress.daily?.ids.length ?? Math.min(poolSize, practiceReviewIds(course, progress).length);
}

const accuracy = (word?: WordProgress) => word?.recent.length ? word.recent.filter(Boolean).length / word.recent.length : 0;

function returnToStudy(course: PracticeCourse, progress: PracticeProgress, ids: string[]) {
  if (!ids.length) return progress;
  const words = { ...progress.words };
  for (const id of ids) words[id] = { ...words[id]!, reviewScore: null, recent: [], reviewMisses: 0 };

  // Incoming words get priority. Keep the existing queue ahead of any displaced words.
  const overflow = Math.min(progress.study.length, Math.max(0, progress.study.length + ids.length - poolSize));
  const displaced = new Set(overflow ? [...progress.study].reverse()
    .sort((a, b) => accuracy(words[a]) - accuracy(words[b])).slice(0, overflow) : []);
  for (const id of displaced) {
    const word = words[id];
    if (word) words[id] = { ...word, recent: [] };
  }

  const study = [...ids.slice(0, poolSize), ...progress.study.filter(id => !displaced.has(id))];
  const priorRound = progress.round;
  const round = priorRound && { ...priorRound, ids: priorRound.ids.filter(id => study.includes(id) || Object.hasOwn(priorRound.answers, id)) };
  return fillStudy(course, {
    ...progress, words, study, round,
    waiting: [...ids.slice(poolSize), ...progress.waiting, ...displaced],
    changes: { ...progress.changes, returned: [...new Set([...progress.changes.returned, ...ids])] },
  });
}

export function settlePracticeDays(course: PracticeCourse, progress: PracticeProgress, date: number) {
  if (date <= progress.date) return progress;

  const completed = progress.daily && !remainingInRound(progress.daily);
  const days = date - progress.date - Number(!!completed);
  const words = { ...progress.words };
  const returned: string[] = [];
  let missedDays = 0;
  for (const id of practiceReviewIds(course, progress)) {
    const word = words[id]!;
    const score = word.reviewScore!;
    const missed = Math.min(days, score - returnScore);
    if (missed <= 0) continue;
    missedDays = Math.max(missedDays, missed);
    words[id] = { ...word, reviewScore: score - missed };
    if (score - missed <= returnScore) returned.push(id);
  }
  returned.sort((a, b) => progress.words[a]!.reviewScore! - progress.words[b]!.reviewScore!
    || (words[a]!.lastReviewed ?? -1) - (words[b]!.lastReviewed ?? -1) || a.localeCompare(b, "en"));
  // A background tab can settle several midnights before the learner checks in.
  // Carry only the unread notice. Today's recap and pool transfers start fresh.
  const pending = progress.changes.checkedIn ? null : progress.changes;
  const changes = {
    ...emptyChanges(),
    missedDays: (pending?.missedDays ?? 0) + missedDays,
    lapsed: [...new Set([...(pending?.lapsed ?? []), ...returned])],
  };
  return returnToStudy(course, { ...progress, date, words, daily: null, changes }, returned);
}

export function startDailyReview(course: PracticeCourse, progress: PracticeProgress, date: number) {
  const today = settlePracticeDays(course, progress, date);
  if (today.daily) return today;
  const ids = practiceReviewIds(course, today).sort((a, b) => {
    const first = today.words[a]!;
    const second = today.words[b]!;
    return (first.lastReviewed ?? -1) - (second.lastReviewed ?? -1)
      || first.reviewScore! - second.reviewScore! || a.localeCompare(b, "en");
  }).slice(0, poolSize);
  return ids.length ? { ...today, daily: { date: today.date, ids, answers: {} } } : today;
}

export function recordDailyAnswer(course: PracticeCourse, progress: PracticeProgress, date: number, sessionDate: number, id: string, correct: boolean) {
  const today = settlePracticeDays(course, progress, date);
  const daily = today.daily;
  const word = today.words[id];
  if (!daily || daily.date !== sessionDate || remainingInRound(daily) !== id || word?.reviewScore == null) return today;

  const reviewMisses = correct ? 0 : word.reviewMisses + 1;
  const updated = {
    ...today,
    daily: { ...daily, answers: { ...daily.answers, [id]: correct } },
    words: { ...today.words, [id]: { ...word, reviewMisses, lastReviewed: daily.date,
      reviewRecent: [...(word.reviewRecent ?? []).slice(-9), correct],
      attempts: word.attempts + 1, correct: word.correct + Number(correct) } },
  };
  return reviewMisses >= 2 ? returnToStudy(course, updated, [id]) : updated;
}

export function startStudyRound(course: PracticeCourse, progress: PracticeProgress, date: number) {
  const ready = fillStudy(course, settlePracticeDays(course, progress, date));
  if (ready.round && remainingInRound(ready.round) || !ready.study.length) return ready;
  const serial = ready.serial + 1;
  return { ...ready, serial, round: { serial, ids: ready.study.slice(0, studyRoundSize), answers: {} } };
}

export function recordStudyAnswer(course: PracticeCourse, progress: PracticeProgress, date: number, serial: number, id: string, correct: boolean) {
  const today = settlePracticeDays(course, progress, date);
  const round = today.round;
  if (!round || round.serial !== serial || remainingInRound(round) !== id || !today.study.includes(id)) return today;

  const previous = today.words[id] ?? newWord();
  const recent = [...previous.recent.slice(-9), correct];
  const score = recent.filter(Boolean).length * 10;
  const learned = recent.length === 10 && score >= mastery;
  const word = { ...previous, recent, attempts: previous.attempts + 1, correct: previous.correct + Number(correct),
    ...(learned ? { reviewRecent: [] } : {}), reviewScore: learned ? score : null };
  const scores = today.changes.studyResults;
  const scoreToday = scores[id] ?? { answered: 0, correct: 0 };

  const study = today.study.filter(wordId => wordId !== id);
  if (!learned) study.splice(correct ? study.length : Math.min(4, study.length), 0, id);
  return fillStudy(course, {
    ...today, study, words: { ...today.words, [id]: word }, round: { ...round, answers: { ...round.answers, [id]: correct } },
    changes: {
      ...today.changes, studyAnswered: today.changes.studyAnswered + 1, studyCorrect: today.changes.studyCorrect + Number(correct),
      studyResults: { ...scores, [id]: { answered: scoreToday.answered + 1, correct: scoreToday.correct + Number(correct) } },
      learned: learned ? [...new Set([...today.changes.learned, id])] : today.changes.learned,
    },
  });
}

export function practiceSummary(course: PracticeCourse, progress: PracticeProgress, scope: ProgressScope) {
  const { model } = course;
  const totals: Partial<Record<ProgressScope, { entries: number; occurrences: number }>> = model.course.totals;
  const baseline = totals[scope];
  if (!baseline) throw new Error("Progress scope does not belong to this vocabulary course");
  let learned = 0, scorableLearned = 0, occurrences = 0, scoredOccurrences = 0, attempts = 0, correct = 0;
  for (const [id, word] of Object.entries(progress.words)) {
    const weight = model.terms.get(id)?.weights[scope];
    if (!weight || !word) continue;
    attempts += word.attempts;
    correct += word.correct;
    if (word.reviewScore !== null) {
      learned++;
      occurrences += weight;
      if (course.scorable.has(id)) {
        scorableLearned++;
        scoredOccurrences += weight;
      }
    }
  }
  let referenceCount = 0, referenceOccurrences = 0;
  for (const id of course.references) {
    const weight = model.terms.get(id)?.weights[scope];
    if (!weight) continue;
    referenceCount++;
    referenceOccurrences += weight;
  }
  const scorableOccurrences = baseline.occurrences - referenceOccurrences;
  return { learned, scorableLearned, total: baseline.entries, scorable: baseline.entries - referenceCount, referenceCount,
    coverage: baseline.occurrences ? occurrences / baseline.occurrences : 0,
    scorableCoverage: scorableOccurrences ? scoredOccurrences / scorableOccurrences : 0, attempts, correct };
}

const integer = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;
const optionalInteger = (value: unknown) => value === null || integer(value);
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

function validHistory(value: unknown, attempts: number) {
  return Array.isArray(value) && value.length <= Math.min(10, attempts) && value.every(item => typeof item === "boolean");
}

function validWord(value: unknown) {
  return object(value) && integer(value.attempts) && integer(value.correct) && value.correct <= value.attempts
    && validHistory(value.recent, value.attempts)
    && (value.reviewRecent === undefined || validHistory(value.reviewRecent, value.attempts))
    && (value.reviewScore === null || integer(value.reviewScore) && value.reviewScore > returnScore && value.reviewScore <= 100)
    && optionalInteger(value.lastReviewed) && integer(value.reviewMisses) && value.reviewMisses <= 1;
}

function validIds(value: unknown, allowed: (id: string) => boolean, limit = Infinity): value is string[] {
  return Array.isArray(value) && value.length <= limit && new Set(value).size === value.length
    && value.every(id => typeof id === "string" && allowed(id));
}

function validRound(value: unknown, allowed: (id: string) => boolean, pending: (id: string) => boolean, limit: number) {
  if (!object(value) || !validIds(value.ids, allowed, limit) || !object(value.answers)) return false;
  const answers = Object.keys(value.answers);
  const recorded = value.answers;
  return answers.length <= value.ids.length && value.ids.slice(0, answers.length)
    .every(id => Object.hasOwn(recorded, id) && typeof recorded[id] === "boolean")
    && value.ids.slice(answers.length).every(pending);
}

function validPractice(value: unknown, course: PracticeCourse): value is StoredPractice {
  if (!object(value) || value.format !== 2 || value.courseRevision !== course.model.course.revision
      || !integer(value.date) || !integer(value.nextIndex) || value.nextIndex >= Math.max(1, course.model.order.length)
      || !integer(value.serial) || !object(value.words) || !object(value.changes)) return false;

  const words = value.words;
  const eligible = (id: string) => course.scorable.has(id);
  const progressWord = (id: string) => eligible(id) && (!Object.hasOwn(words, id) || (words[id] as WordProgress).reviewScore === null);
  if (!Object.entries(words).every(([id, word]) => course.model.terms.has(id) && validWord(word))
      || !validIds(value.study, progressWord, poolSize) || !validIds(value.waiting, progressWord)
      || value.study.some(id => (value.waiting as string[]).includes(id))) return false;

  const study = new Set(value.study);
  const { studyAnswered, studyCorrect, studyResults, checkedIn } = value.changes;
  const validDailyCount = studyAnswered === undefined && studyCorrect === undefined
    || integer(studyAnswered) && integer(studyCorrect) && studyCorrect <= studyAnswered;
  const validStudyResults = studyResults === undefined || object(studyResults) && Object.entries(studyResults).every(([id, result]) =>
    eligible(id) && object(result) && integer(result.answered) && result.answered > 0 && integer(result.correct) && result.correct <= result.answered);
  return integer(value.changes.missedDays) && validIds(value.changes.learned, eligible) && validIds(value.changes.returned, eligible)
    && validIds(value.changes.lapsed, eligible) && validDailyCount && validStudyResults && (checkedIn === undefined || typeof checkedIn === "boolean")
    && (value.round === null || object(value.round) && value.serial > 0 && value.round.serial === value.serial
      && validRound(value.round, eligible, id => study.has(id), studyRoundSize))
    && (value.daily === null || object(value.daily) && value.daily.date === value.date
      && validRound(value.daily, eligible, id => (words[id] as WordProgress | undefined)?.reviewScore != null, poolSize));
}

function applyPracticeHolds(course: PracticeCourse, saved: PracticeProgress) {
  if (!course.paused.size) return saved;
  const active = (id: string) => !course.paused.has(id);
  // An answered question is still part of its round. Never invent an answer
  // for a pending one or discard the saved score for a paused word.
  const trim = <T extends Round>(round: T | null) => {
    if (!round) return null;
    const ids = round.ids.filter(id => active(id) || Object.hasOwn(round.answers, id));
    return ids.length ? { ...round, ids } : null;
  };
  const study = saved.study.filter(active);
  const next = { ...saved, study, waiting: saved.waiting.filter(active), round: trim(saved.round), daily: trim(saved.daily) };
  return study.length < saved.study.length ? fillStudy(course, next) : next;
}

export function readPracticeProgress(raw: string, course: PracticeCourse, date: number): PracticeProgress {
  const value: unknown = JSON.parse(raw);
  if (validPractice(value, course)) return settlePracticeDays(course, applyPracticeHolds(course, {
    ...value, changes: { ...emptyChanges(), ...value.changes },
  }), date);
  if (!object(value) || value.format !== 1) throw new Error("Choose a valid progress file for this course.");

  const old = parseProgress(raw, course.model);
  const unit = course.model.course.units[old.unit - 1]!;
  const nextIndex = course.model.order.indexOf(unit.ids[old.batch * batchSize]!);
  const words: PracticeProgress["words"] = {};
  const waiting: string[] = [];
  for (const id of course.model.order) {
    const record = old.words[id];
    if (!record) continue;
    words[id] = { ...newWord(), attempts: record.firstAttempts, correct: record.correct,
      reviewScore: record.learnedAt === null ? null : mastery,
      lastReviewed: record.lastReviewAt === null ? null : localVocabularyDay(record.lastReviewAt) };
    if (record.learnedAt === null && course.scorable.has(id) && !course.paused.has(id)) waiting.push(id);
  }
  return fillStudy(course, { format: 2, courseRevision: old.courseRevision, date, nextIndex, words, waiting,
    study: [], serial: 0, round: null, daily: null, changes: emptyChanges() });
}
