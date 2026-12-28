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

// A gap has two possible screen positions at a line break. Keep the chosen
// row's anchor for the marker, and the gap index for the actual insertion.
type Box = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

export function verseDrop(tray: Box, tiles: Box[], x: number, y: number, rtl: boolean) {
  const slop = 22;
  if (x < tray.left - slop || x > tray.right + slop ||
      y < tray.top - slop || y > tray.bottom + slop) return null;
  if (!tiles.length) return { gap: 0, anchor: -1, side: "before" } as const;

  // Flex centers each tile vertically within its row, even for a wrapped word.
  const center = (tile: Box) => (tile.top + tile.bottom) / 2;
  let row = center(tiles[0]!);
  for (const tile of tiles) {
    if (Math.abs(center(tile) - y) < Math.abs(row - y)) row = center(tile);
  }
  let last = 0;
  for (const [i, tile] of tiles.entries()) {
    if (Math.abs(center(tile) - row) > 1) continue;
    const middle = (tile.left + tile.right) / 2;
    if (rtl ? x > middle : x < middle) return { gap: i, anchor: i, side: "before" } as const;
    last = i;
  }
  return { gap: last + 1, anchor: last, side: "after" } as const;
}

export function dropTile(line: number[], id: number, gap: number) {
  // The marker was measured while the original tile still occupied its space.
  const from = line.indexOf(id);
  return moveTile(line, id, from >= 0 && from < gap ? gap - 1 : gap);
}
