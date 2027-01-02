import type { DailyEdition } from "./daily-edition";

export const devotionalMode = "devotional";

export function devotionalSearch(date?: string, edition: DailyEdition = "kjv", readingIndex = 0) {
  const params = new URLSearchParams({ mode: devotionalMode });
  if (date) params.set("date", date);
  if (edition !== "kjv") params.set("edition", edition);
  if (readingIndex > 0) params.set("reading", String(readingIndex + 1));
  return "?" + params;
}

export function devotionalDate(requested: string | null, today: string) {
  if (!requested || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(requested)) return today;
  const date = new Date(requested);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(requested) ? requested : today;
}
