// Only these editions cover both Testaments and have verified address maps.
export const dailyEditions = {
  kjv: "King James Version",
  web: "World English Bible Updated (U.S.)",
  asv: "American Standard Version",
  bsb: "Berean Standard Bible",
  bbe: "Bible in Basic English",
} as const;

export type DailyEdition = keyof typeof dailyEditions;

export function dailyEdition(value: string | null): DailyEdition {
  return value && Object.hasOwn(dailyEditions, value) ? value as DailyEdition : "kjv";
}

const key = "shk.daily-edition";

export function readDailyEdition(): DailyEdition {
  try {
    return dailyEdition(window.localStorage.getItem(key));
  } catch {
    return "kjv";
  }
}

export function rememberDailyEdition(edition: DailyEdition) {
  try {
    window.localStorage.setItem(key, edition);
  } catch {
    // The current page can still change editions if browser storage is blocked.
  }
}
