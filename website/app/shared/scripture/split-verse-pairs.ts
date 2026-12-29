import type { ScriptureChapter, ScriptureVerse } from "./lookup";

export type SplitRow = {
  label: string;
  kjv?: ScriptureVerse;
  greek?: ScriptureVerse;
  uncertain: boolean;
};

function singleReading(verse: ScriptureVerse | undefined) {
  return !verse || (verse.covers.length === 1 && verse.covers[0] === verse.label);
}

export function pairSplitVerses(kjv: ScriptureChapter, greek: ScriptureChapter): SplitRow[] {
  const left = new Map(kjv.verses.map(verse => [verse.label, verse]));
  const right = new Map(greek.verses.map(verse => [verse.label, verse]));
  const labels = [...new Set([...left.keys(), ...right.keys()])].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  return labels.map(label => {
    const kjv = left.get(label);
    const greek = right.get(label);
    return { label, kjv, greek, uncertain: !singleReading(kjv) || !singleReading(greek) };
  });
}
