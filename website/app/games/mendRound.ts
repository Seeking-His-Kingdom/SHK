export const shapes = ["circle", "triangle", "square", "heart", "star", "diamond"] as const;
export type Shape = typeof shapes[number];
export type Piece = { kind: "patch" | "hole"; shape: Shape };
export type Repair = {
  holes: Shape[];
  patches: Shape[];
  sewn: Shape[];
  picked?: Piece;
  retry?: Piece;
  hint?: boolean;
};

function shuffle(items: Shape[], draw: () => number) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(draw() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

// The first board also renders on the server. Use the other three outlines
// next, then a mix. The tray never starts with a piece directly below its hole.
export function newRepair(last?: Repair, earlier?: Repair, draw = Math.random): Repair {
  let holes: Shape[] = ["circle", "triangle", "square"];
  if (last) {
    holes = shapes.filter(shape => !last.holes.includes(shape));
    if (earlier) holes[0] = last.holes[Math.floor(draw() * last.holes.length)]!;
    holes = shuffle(holes, draw);
  }
  const shift = last && draw() < .5 ? 2 : 1;
  return { holes, patches: [...holes.slice(shift), ...holes.slice(0, shift)], sewn: [] };
}

export function mended(board: Repair) {
  return board.sewn.length === board.holes.length;
}

export function choose(board: Repair, piece: Piece): Repair {
  const { picked, sewn, holes, patches } = board;
  if (!holes.includes(piece.shape) || sewn.includes(piece.shape)) return board;
  const base = { holes, patches, sewn };
  if (!picked || picked.kind === piece.kind) {
    return { ...base, hint: board.hint, picked: picked?.shape === piece.shape ? undefined : piece };
  }
  if (picked.shape !== piece.shape) return { ...board, retry: piece };
  return { ...base, sewn: [...sewn, piece.shape] };
}

export function guide(board: Repair): Piece | undefined {
  if (mended(board)) return;
  if (board.picked) {
    return { kind: board.picked.kind === "patch" ? "hole" : "patch", shape: board.picked.shape };
  }
  return { kind: "patch", shape: board.patches.find(shape => !board.sewn.includes(shape))! };
}

// Accept near misses around each outline, but never snap across to a
// different hole just because it would be the right answer.
type Box = { left: number; top: number; width: number; height: number };
export function dropHole(x: number, y: number, boxes: Box[]) {
  let nearest = -1;
  let distance = Infinity;
  boxes.forEach(({ left, top, width, height }, i) => {
    const dx = Math.abs(x - left - width / 2), dy = Math.abs(y - top - height / 2);
    const d = Math.hypot(dx, dy);
    if (dx <= width / 2 + 12 && dy <= height / 2 + 12 && d < distance) {
      distance = d;
      nearest = i;
    }
  });
  return nearest;
}
