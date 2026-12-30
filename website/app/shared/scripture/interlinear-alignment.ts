export type InterlinearRange = readonly [start: number, end: number];
export type InterlinearGroup = readonly [kjv: InterlinearRange, greek: readonly InterlinearRange[]];
export type InterlinearWord = { readonly range: InterlinearRange; readonly id: string };
export type InterlinearVerse = {
  readonly state: "verified" | "partial" | "unresolved";
  readonly groups: readonly InterlinearGroup[];
};

function isRange(value: unknown, text: string): value is InterlinearRange {
  if (!Array.isArray(value) || value.length !== 2) return false;
  const [start, end] = value;
  const splitsSurrogate = (offset: number) => /[\uDC00-\uDFFF]/u.test(text.charAt(offset));
  return Number.isSafeInteger(start) && Number.isSafeInteger(end) && start >= 0
    && end > start && end <= text.length && !splitsSurrogate(start) && !splitsSurrogate(end)
    && text.slice(start, end).trim().length > 0;
}

export function parseInterlinearWords(value: unknown, greek: string): InterlinearWord[] | null {
  if (!value || typeof value !== "object" || !("text" in value) || value.text !== greek
    || !("words" in value) || !Array.isArray(value.words)) return null;
  const words: InterlinearWord[] = [];
  let previousEnd = 0;
  for (const word of value.words) {
    if (!Array.isArray(word) || word.length !== 5) return null;
    const [start, end, id] = word;
    const range = [start, end];
    if (!isRange(range, greek) || start < previousEnd || typeof id !== "string" || !/^G\d{4}$/u.test(id)) return null;
    previousEnd = end;
    words.push({ range, id });
  }
  return words;
}

export function interlinearWordsForGroup(ranges: readonly InterlinearRange[], words: readonly InterlinearWord[]) {
  return ranges.flatMap(([start, end]) => {
    const word = words.find(({ range }) => range[0] === start && range[1] === end);
    return word ? [word] : [];
  });
}

export function parseInterlinearVerse(value: unknown, kjv: string, greek: string): InterlinearVerse | null {
  if (!value || typeof value !== "object" || !("state" in value) || !("groups" in value)) return null;
  const { state, groups } = value;
  if (state !== "verified" && state !== "partial" && state !== "unresolved") return null;
  if (!Array.isArray(groups) || (groups.length === 0) !== (state === "unresolved")) return null;
  let kjvEnd = 0;
  const greekRanges = new Map<number, number>();
  for (const group of groups) {
    if (!Array.isArray(group) || group.length !== 2) return null;
    const [englishRange, greekGroup] = group;
    if (!isRange(englishRange, kjv) || englishRange[0] < kjvEnd || !Array.isArray(greekGroup) || !greekGroup.length) return null;
    kjvEnd = englishRange[1];
    let greekEnd = 0;
    for (const range of greekGroup) {
      if (!isRange(range, greek) || range[0] < greekEnd) return null;
      if (greekRanges.has(range[0]) && greekRanges.get(range[0]) !== range[1]) return null;
      greekRanges.set(range[0], range[1]);
      greekEnd = range[1];
    }
  }
  let greekEnd = 0;
  for (const [start, end] of [...greekRanges].sort(([left], [right]) => left - right)) {
    if (start < greekEnd) return null;
    greekEnd = end;
  }
  return { state, groups };
}
