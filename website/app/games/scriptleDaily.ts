import { dailyRound, guessLimit, submitGuess, type Person, type Round } from "./scriptleRound.ts";

// Both entry points supply the same Central calendar date. Persist guesses only,
// so the answer and all clues always come from the current roster.
export function scriptleDay(date: string) {
  return Date.parse(date) / 86_400_000;
}

export function restoreScriptle(people: Person[], date: string, saved: string | null) {
  const fresh = dailyRound(people, scriptleDay(date));
  if (!saved) return fresh;
  try {
    const ids: unknown = JSON.parse(saved);
    if (!Array.isArray(ids) || ids.length > guessLimit) return fresh;
    let round = fresh;
    for (const id of ids) {
      const guess = people.find(p => p.id === id);
      if (!guess) return fresh;
      const next = submitGuess(round, guess);
      if (next === round) return fresh;
      round = next;
    }
    return round;
  } catch {
    return fresh;
  }
}

const temporary = new Map<string, string>();
const changed = "shk:scriptle-daily";
const storageKey = (date: string) => "shk.scriptle.daily.v1." + date;

export function temporaryScriptle(date: string) {
  return temporary.has(date);
}

export function readScriptle(date: string) {
  if (temporary.has(date)) return temporary.get(date)!;
  try {
    return window.localStorage.getItem(storageKey(date));
  } catch {
    return null;
  }
}

export function saveScriptle(date: string, round: Round) {
  const saved = JSON.stringify(round.guesses.map(p => p.id));
  try {
    if (round.guesses.length) window.localStorage.setItem(storageKey(date), saved);
    else window.localStorage.removeItem(storageKey(date));
    temporary.delete(date);
  } catch {
    temporary.set(date, saved);
  }
  window.dispatchEvent(new Event(changed));
}

export function subscribeScriptle(update: () => void) {
  window.addEventListener(changed, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(changed, update);
    window.removeEventListener("storage", update);
  };
}
