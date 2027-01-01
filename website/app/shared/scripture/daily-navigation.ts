import { devotionalDate } from "./devotional-link.ts";

// Once Central time determines today, work with calendar dates, independent of device time zone.
export function dailyReadingDate(requested: string | null, today: string) {
  const date = devotionalDate(requested, today);
  return date > today ? today : date;
}

export function shiftDay(date: string, days: number) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

export function shiftMonth(date: string, months: number) {
  const result = new Date(date);
  const day = result.getUTCDate();
  result.setUTCMonth(result.getUTCMonth() + months + 1, 0);
  result.setUTCDate(Math.min(day, result.getUTCDate()));
  return result.toISOString().slice(0, 10);
}
