export const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const limit = 6;
export const normalize = (text: string) => text.trim().replace(/\s+/g, " ");
export function valid(text: string) {
  const word = normalize(text);
  return word.length <= 48 && /[a-z]/i.test(word) && /^[a-z0-9 .,!?&:;’'()–—-]+$/i.test(word);
}

// Multiple identities and book titles may all produce the same board.
// Filter before deduplication so aliases find the selected spelling only.
export function wordPool(entries: { playableSpelling: string; aliases: readonly string[] }[], query = "") {
  const text = normalize(query).toLowerCase();
  const spellings = new Map<string, string>();
  for (const { playableSpelling, aliases } of entries) {
    const word = normalize(playableSpelling);
    const key = word.toLowerCase();
    if (!valid(word) || spellings.has(key)) continue;
    if (!key.includes(text) && !aliases.some(alias => alias.toLowerCase().includes(text))) continue;
    spellings.set(key,word);
  }
  return [...spellings.values()].sort();
}

export function draw(words: string[], previous?: string) {
  const pool = words.length > 1 ? words.filter(word => word !== previous) : words;
  return pool[Math.floor(Math.random()*pool.length)];
}

export function board(word: string, guesses: string) {
  const upper = word.toUpperCase();
  const misses = [...guesses].filter(c => !upper.includes(c)).length;
  const masked = [...upper].map(c => alphabet.includes(c) && !guesses.includes(c) ? "_" : c).join("");
  const won = !masked.includes("_");
  return { misses, won, done: won || misses >= limit, masked };
}

export function guess(word: string, guesses: string, key: string) {
  const letter = key.toUpperCase();
  if (!/^[A-Z]$/.test(letter) || guesses.includes(letter) || board(word, guesses).done) return guesses;
  return guesses + letter;
}
