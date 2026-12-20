import type { PortableEntry } from "./projection";

export interface DestinationResult {
  id: string;
  name: string;
  url: string;
  parentName?: string;
}

function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase()
    .replace(/[.'’]/gu, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

// One substitution, adjacent swap, insertion or deletion in a complete word.
// Keep short words and abbreviations such as PPS precise.
function oneTypo(query: string, word: string) {
  if (query.length < 4 || word.length < 4 || Math.abs(query.length - word.length) > 1) return false;
  let i = 0;
  while (i < query.length && query[i] === word[i]) i++;
  if (query.length !== word.length) {
    const [short, long] = query.length < word.length ? [query, word] : [word, query];
    return short.slice(i) === long.slice(i + 1);
  }
  return query.slice(i + 1) === word.slice(i + 1) ||
    (query[i] === word[i + 1] && query[i + 1] === word[i] && query.slice(i + 2) === word.slice(i + 2));
}

function indexDestination(entry: PortableEntry, url: string, parentName?: string) {
  const name = normalize(entry.name);
  const aliases = entry.aliases.map(normalize);
  const fields = [
    [name, ...aliases].join(" ").split(" "),
    entry.keywords.map(normalize).join(" ").split(" "),
    normalize(parentName ?? "").split(" "),
  ];
  const result: DestinationResult = { id: entry.id, name: entry.name, url, parentName };

  function rank(query: string, words: string[]) {
    if (name === query) return 0;
    if (aliases.includes(query)) return 1;
    if (name.startsWith(query)) return 2;

    // Every query word must match. The weakest field determines the tier.
    let tier = 0;
    let corrected = false;
    for (const word of words) {
      let field = fields.findIndex(tokens => tokens.some(token => token.startsWith(word)));
      if (field === -1) {
        if (corrected) return -1;
        field = fields.findIndex(tokens => tokens.some(token => oneTypo(word, token)));
        if (field === -1) return -1;
        corrected = true;
      }
      tier = Math.max(tier, field);
    }
    return (corrected ? 6 : 3) + tier;
  }
  return { result, rank };
}

export function createDestinationSearch(entries: readonly PortableEntry[]) {
  // The validated snapshot has unique IDs and URLs. Index each destination once,
  // including eligible shortcuts outside the visible Site Map.
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const index = entries.flatMap(entry => {
    if (!entry.searchable || !entry.url) return [];
    const parent = entry.parent_id ? byId.get(entry.parent_id) : undefined;
    return [indexDestination(entry, entry.url, parent?.name)];
  });

  return (input: string): DestinationResult[] => {
    const query = normalize(input);
    if (!query) return [];
    const words = query.split(" ");
    // Stable sorting keeps Site Map order when relevance is tied.
    return index.map(({ result, rank }) => ({ result, score: rank(query, words) }))
      .filter(hit => hit.score >= 0)
      .sort((a, b) => a.score - b.score)
      .map(hit => hit.result);
  };
}
