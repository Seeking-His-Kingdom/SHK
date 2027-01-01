import { initialPractice, readPracticeProgress, settlePracticeDays,
  type PracticeCourse, type PracticeProgress } from "./vocabulary-practice.ts";

export type PracticeUpdate = (current: PracticeProgress, date: number) => PracticeProgress;

const unavailable = "This browser could not save progress. Export a backup from Vocabulary home before leaving.";
const conflict = "Saved progress changed elsewhere. Export this session before reloading or importing a backup.";
const invalid = "Saved progress could not be loaded. Export this session or import a valid backup.";

// Compare with the last successful read/write, never with a newer unsaved answer.
export function vocabularySession(course: PracticeCourse, day: number, storage: () => Pick<Storage, "getItem" | "setItem">) {
  const prefix = "shk." + course.model.language + "-vocabulary.progress.v";
  const key = prefix + "2";
  let progress = initialPractice(course, day);
  let snapshot: string | null | undefined;
  let dirty = false;
  let warning = "";

  function refresh(date: number, replace = false) {
    let raw: string | null;
    let legacy: string | null = null;
    try {
      raw = storage().getItem(key);
      if (snapshot === undefined && raw === null) legacy = storage().getItem(prefix + "1");
    } catch {
      return unavailable;
    }
    if (replace) return "";
    if (raw === snapshot && !legacy) return "";
    if (dirty) return snapshot === undefined && raw === null && !legacy ? "" : conflict;
    try {
      const source = raw ?? legacy;
      progress = source === null ? initialPractice(course, date) : readPracticeProgress(source, course, date);
      snapshot = raw;
      // Migrate an old backup or save the day rollover once, after mounting.
      dirty = source !== null && JSON.stringify(progress) !== raw;
      return "";
    } catch {
      return invalid;
    }
  }

  warning = refresh(day);
  function update(date: number, transform?: PracticeUpdate, replace = false) {
    warning = refresh(date, replace);
    const settled = settlePracticeDays(course, progress, date);
    const next = transform ? transform(settled, date) : settled;
    if (progress !== next) dirty = true;
    progress = next;
    if (dirty && !warning) {
      try {
        const raw = JSON.stringify(progress);
        storage().setItem(key, raw);
        snapshot = raw;
        dirty = false;
      } catch {
        warning = unavailable;
      }
    }
    return progress;
  }

  return { key, update, get progress() { return progress; }, get warning() { return warning; } };
}
