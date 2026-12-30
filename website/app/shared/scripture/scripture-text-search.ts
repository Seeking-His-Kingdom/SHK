export type ScriptureSearchVerse = readonly [reference: string, text: string];

export type ScriptureSearchCorpus = {
  readonly format: 1;
  readonly edition: string;
  readonly revision: string;
  readonly manifestSha256: string;
  readonly metadata: unknown;
  readonly verses: readonly ScriptureSearchVerse[];
};

export type ScriptureSearchHit = {
  readonly edition: string;
  readonly reference: string;
  readonly text: string;
  /** Half-open UTF-16 offsets into the original verse text. */
  readonly matches: readonly { start: number; end: number }[];
};

export function kjvSearchCorpusPath(revision: string) {
  return `scripture/kjv/${revision}/text-search.v1.json`;
}

const words = /[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['‘’][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*/gu;

export function hasScriptureSearchWords(text: string) {
  return text.search(words) !== -1;
}

function normalizeWord(word: string) {
  return word.normalize("NFC").toLowerCase().replace(/[‘’]/gu, "'");
}

/** Match successive whole words within one verse and keep the corpus's Bible order. */
export function searchScriptureText(corpus: ScriptureSearchCorpus, query: string): ScriptureSearchHit[] {
  const queryWords = Array.from(query.matchAll(words), ([word]) => normalizeWord(word));
  const firstWord = queryWords[0];
  if (!firstWord) return [];

  const useAsciiShortcut = /^[a-z0-9]+$/u.test(firstWord);
  const results: ScriptureSearchHit[] = [];
  for (const [reference, text] of corpus.verses) {
    // A missing first word rules out a match. Whole-word checks and offsets still use the source text.
    // Restrict the shortcut to ASCII, whose case conversion is independent of adjoining words.
    if (useAsciiShortcut && !text.normalize("NFC").toLowerCase().includes(firstWord)) continue;

    const tokens = Array.from(text.matchAll(words), ({ 0: word, index }) =>
      ({ word: normalizeWord(word), start: index, end: index + word.length }));
    const matches: { start: number; end: number }[] = [];
    for (let position = 0; position <= tokens.length - queryWords.length; position++) {
      const first = tokens[position];
      const last = tokens[position + queryWords.length - 1];
      if (first?.word === firstWord && last && queryWords.every((word, offset) => tokens[position + offset]?.word === word)) {
        matches.push({ start: first.start, end: last.end });
      }
    }
    if (matches.length) results.push({ edition: corpus.edition, reference, text, matches });
  }
  return results;
}
