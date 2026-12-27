export type Passage = { book: string; chapter: number; verse: number; endVerse?: number; text: string };

export function reference(passage: Passage, level: number) {
  if (level < 1) return "";
  const { book, chapter, verse } = passage;
  return book + (level >= 2 ? " " + chapter : "") + (level >= 3 ? ":" + verse + (passage.endVerse ? "–" + passage.endVerse : "") : "");
}

// One ID per occurrence. Only the word matters when checking a placement.
export function tokens(text: string) {
  // Keep apostrophes and hyphens inside words. Only the tile loses display punctuation.
  return text.split(/\s+/u).map(word => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, ""))
    .filter(Boolean);
}

export function matches(words: string[], ids: number[]) {
  return words.length === ids.length && ids.every((id,i) => words[id]?.toLowerCase() === words[i]!.toLowerCase());
}

export function shuffledIds(words: string[], random = Math.random) {
  const ids = words.map((_,i)=>i);
  for (let i=ids.length-1;i>0;i--) {
    const j = Math.floor(random()*(i+1));
    [ids[i],ids[j]] = [ids[j]!,ids[i]!];
  }
  if (matches(words,ids)) {
    const other = ids.findIndex(id => words[id]!.toLowerCase() !== words[ids[0]!]!.toLowerCase());
    if (other > 0) [ids[0],ids[other]] = [ids[other]!,ids[0]!];
  }
  return ids;
}

export function moveTile(line: number[], id: number, position: number) {
  if (position < 0 || position > line.length) return line;
  const next = line.filter(tile => tile !== id);
  next.splice(position,0,id);
  return next;
}
