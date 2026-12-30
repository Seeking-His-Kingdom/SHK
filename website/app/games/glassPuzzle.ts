import type { Picture } from "./glassScenes";

export const windowArch = "M0 400V180a180 180 0 0 1 360 0V400Z";

// Keep the same coordinate system for taps, cropped pieces and drag previews.
// The square sits inside the original 360 × 400 view with 20 units of space on each end.
export function windowFrame(picture: Picture) {
  return picture.panel ? "M0 20H360V380H0Z" : windowArch;
}

// Stop the sky behind the sails. Otherwise slivers of sky below the sails
// would be draggable as part of the same piece on the other side of the boat.
export function puzzlePicture(picture: Picture): Picture {
  if (picture.detail !== "boat") return picture;
  const cuts: Record<string, string> = {
    "Upper sky": "M-2 220V-2H362V220Z",
    "Left sky": "M-2 72Q134 86 150 155L130 207H-2Z",
    "Right sky": "M362 78Q240 126 208 161L221 208H362Z",
    "Left shore": "M-2 176Q47 173 119 209L177 209V303H-2Z",
    "Right shore": "M362 169Q312 157 236 209H177V303H362Z",
  };
  return { ...picture, panes: picture.panes.map(p => ({ ...p, path: cuts[p.name] ?? p.path })) };
}

export type Puzzle = {
  tray: (number | null)[];
  waiting: number[];
  placed: number[];
  selected: number | null;
  hint: boolean;
  retry: boolean;
};

export function dealPieces(picture: Picture, random = Math.random): Puzzle {
  const order = picture.panes.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return { tray: order.slice(0, 3), waiting: order.slice(3), placed: [], selected: null, hint: false, retry: false };
}

export function selectPiece(game: Puzzle, piece: number): Puzzle {
  if (!game.tray.includes(piece) || game.selected === piece) return game;
  return { ...game, selected: piece, hint: false, retry: false };
}

export function pieceHint(game: Puzzle): Puzzle {
  const selected = game.selected ?? game.tray.find(id => id !== null);
  return selected === undefined ? game : { ...game, selected, hint: true };
}

export function fitPiece(game: Puzzle, piece: number, fits: boolean): Puzzle {
  const slot = game.tray.indexOf(piece);
  if (slot < 0) return game;
  if (!fits) return { ...game, selected: piece, hint: true, retry: true };
  const tray = game.tray.slice();
  tray[slot] = game.waiting[0] ?? null;
  return { tray, waiting: game.waiting.slice(1), placed: [...game.placed, piece], selected: null, hint: false, retry: false };
}

// Match the visible part of each pane. Later layers cover parts of earlier
// ones (e.g. the boat sits in front of the shore). Build this map once at pick time.
export function measureWindow(picture: Picture) {
  const canvas = document.createElement("canvas");
  canvas.width = 360;
  canvas.height = 400;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.clip(new Path2D(windowFrame(picture)));
  picture.panes.forEach(({ path }, i) => {
    ctx.fillStyle = "rgb(" + (i + 1) + ",0,0)";
    ctx.fill(new Path2D(path));
  });
  const pixels = ctx.getImageData(0, 0, 360, 400).data;
  const bounds = picture.panes.map(() => ({ left: 360, top: 400, right: 0, bottom: 0 }));
  const map = new Uint8Array(360 * 400);
  for (let i = 0; i < map.length; i++) {
    const id = pixels[4 * i]!;
    const box = bounds[id - 1];
    if (!box || pixels[4 * i + 3]! < 200) continue;
    // Blended outline pixels can look like another piece. Exclude them from both crops and drops.
    if (pixels[4 * (i-1)] !== id || pixels[4 * (i+1)] !== id ||
        pixels[4 * (i-360)] !== id || pixels[4 * (i+360)] !== id) continue;
    map[i] = id;
    const x = i % 360, y = Math.floor(i / 360);
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y);
  }
  const views = bounds.map(b => [b.left - 5, b.top - 5, b.right - b.left + 11, b.bottom - b.top + 11].join(" "));
  return { map, views, bounds };
}

// Convert a small fingertip margin to artwork units at the current zoom.
export function fitsAt(map: Uint8Array, piece: number, x: number, y: number, scale: number) {
  const radius = Math.min(32, Math.max(10, 15 / scale));
  for (let row = Math.max(0, Math.ceil(y - radius)); row <= Math.min(399, y + radius); row++) {
    const dx = Math.sqrt(Math.max(0, radius ** 2 - (row - y) ** 2));
    for (let col = Math.max(0, Math.ceil(x - dx)); col <= Math.min(359, x + dx); col++) {
      if (map[row * 360 + col] === piece + 1) return true;
    }
  }
  return false;
}

// The preview floats above a finger. Children can aim with either the glass
// or the pointer. Taps use only their contact point.
export function puzzleDrop(
  glass: ReturnType<typeof measureWindow>, piece: number,
  rect: Pick<DOMRect, "left" | "top" | "width" | "height">,
  clientX: number, clientY: number, lift = 0,
) {
  const scale = rect.width / 398;
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const inWindow = (py: number) => x >= -12 && x <= rect.width + 12 && py >= -12 && py <= rect.height + 12;
  const matches = (py: number) => fitsAt(glass.map, piece, x / scale - 19, py / scale - 19, scale);
  const overGlass = lift > 0 && inWindow(y - lift);
  const overPointer = inWindow(y);
  if (overGlass) {
    // The center of a curved piece may be in the hole in its own shape.
    const box = glass.bounds[piece]!;
    const cx = ((box.left + box.right + 1) / 2 + 19) * scale;
    const cy = ((box.top + box.bottom + 1) / 2 + 19) * scale;
    if (Math.hypot(x - cx, y - lift - cy) <= 15 || matches(y - lift)) return { inside: true, fits: true };
  }
  return { inside: overGlass || overPointer, fits: overPointer && matches(y) };
}
