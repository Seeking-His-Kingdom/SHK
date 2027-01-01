const centralDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit",
});

export function centralDay(now = new Date()) {
  return centralDate.format(now);
}

export const dailyPsalmStart = "2027-01-01";

export function dailyPsalm(date: string) {
  if (date < dailyPsalmStart) return null;
  // Subtract calendar dates, so a 23- or 25-hour day still advances one psalm.
  const days = (Date.parse(date) - Date.UTC(2027, 2, 28)) / 86_400_000;
  return ((days % 150) + 150) % 150 + 1;
}
