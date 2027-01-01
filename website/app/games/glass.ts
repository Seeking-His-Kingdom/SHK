import type { OriginalDetail, Pane, Picture } from "./glassScenes";

export const colors = [
  { name: "Gold", motif: "stars", bright: "#ffca28", soft: "#ffe07e" },
  { name: "Orange", motif: "rings", bright: "#ff8229", soft: "#ffb46a" },
  { name: "Red", motif: "hearts", bright: "#ed3654", soft: "#ff8992" },
  { name: "Purple", motif: "diamonds", bright: "#9351e3", soft: "#c498f7" },
  { name: "Blue", motif: "waves", bright: "#2266d5", soft: "#719bfb" },
  { name: "Turquoise", motif: "dots", bright: "#0ccacb", soft: "#69e4e2" },
  { name: "Green", motif: "leaves", bright: "#49b84b", soft: "#98df7a" },
  { name: "Pink", motif: "stripes", bright: "#ed5fa4", soft: "#ffacd0" },
  { name: "Brown", motif: "squares", bright: "#99533a", soft: "#c98961" },
  { name: "Cream", motif: "flowers", bright: "#fff0be", soft: "#fff9e8" },
] as const;

export type Tone = "bright" | "soft";
export type Paint = number | null;
export interface Drawing {
  panes: Paint[];
  undo: { pane: number; before: Paint }[];
  tone: Tone;
}

export function clearWindow(size: number, previous?: Drawing): Drawing {
  return {
    panes: Array<Paint>(size).fill(null),
    undo: [],
    tone: previous?.tone === "bright" ? "soft" : "bright",
  };
}

export function paintPane(drawing: Drawing, pane: number, paint: Paint): Drawing {
  const before = drawing.panes[pane];
  if (before === undefined || paint === before || (paint !== null && !colors[paint])) return drawing;
  const panes = drawing.panes.slice();
  panes[pane] = paint;
  return { ...drawing, panes, undo: [...drawing.undo, { pane, before }] };
}

export function undoPaint(drawing: Drawing): Drawing {
  const action = drawing.undo.at(-1);
  if (!action) return drawing;
  const panes = drawing.panes.slice();
  panes[action.pane] = action.before;
  return { ...drawing, panes, undo: drawing.undo.slice(0, -1) };
}

export type Coloring = "free" | "quick" | "full" | "series";

// The SVG layers overlap, so proximity of number labels doesn't reliably
// identify neighbors. Keep touching panes and prominent pairs distinct.
// List each pair once, with the earlier pane on the right.
const contrast: Record<OriginalDetail, Record<string, string[]>> = {
  star: {
    "Upper right sky": ["Upper left sky"],
    "Left ray": ["Upper left sky"],
    "Right ray": ["Upper right sky", "Left ray"],
    "Left sky": ["Left ray"],
    "Right sky": ["Right ray", "Left sky"],
    Star: ["Upper left sky", "Upper right sky", "Left ray", "Right ray", "Left sky", "Right sky"],
    "Left house": ["Left sky"],
    "Left roof": ["Left house", "Left sky"],
    "Right house": ["Right sky", "Left house"],
    "Right roof": ["Right house", "Right sky", "Left roof"],
    "Tall house": ["Left house", "Right house", "Left roof", "Right roof"],
    "Round roof": ["Tall house", "Left roof", "Right roof", "Star", "Left sky", "Right sky"],
    Door: ["Tall house"],
  },
  boat: {
    "Left sky": ["Upper sky"],
    "Right sky": ["Upper sky", "Left sky"],
    Sun: ["Upper sky", "Right sky"],
    "Left shore": ["Left sky", "Upper sky"],
    "Right shore": ["Right sky", "Upper sky", "Left shore"],
    "Large sail": ["Upper sky", "Left sky", "Left shore"],
    "Small sail": ["Upper sky", "Right sky", "Right shore", "Large sail", "Sun"],
    Boat: ["Left shore", "Right shore", "Upper sky", "Large sail", "Small sail"],
    "Rolling wave": ["Left shore", "Right shore", "Boat"],
    "Near wave": ["Rolling wave"],
  },
  sheep: {
    "Left sky": ["Morning sky"],
    "Right sky": ["Morning sky", "Left sky"],
    Sun: ["Morning sky", "Left sky"],
    "Far hill": ["Left sky", "Morning sky"],
    "High hill": ["Right sky", "Morning sky", "Far hill"],
    Meadow: ["Far hill", "High hill"],
    "Left bank": ["Meadow"],
    "Right bank": ["Meadow", "Left bank"],
    Fleece: ["Morning sky", "Left sky", "Right sky", "Far hill", "High hill", "Meadow", "Right bank"],
    "Face and ears": ["Fleece", "Far hill", "Meadow"],
    "Fluffy curls": ["Face and ears", "Fleece", "Morning sky", "Left sky", "Sun"],
  },
};

export function shuffleColors(picture: Picture, random = Math.random): Picture {
  const assigned = new Map<string, number>();
  const palette = colors.map((_, i) => i);
  const panes = picture.panes.map(pane => {
    const neighbors = picture.panel ? pane.neighbors ?? [] : contrast[picture.detail][pane.name] ?? [];
    const avoid = new Set(neighbors.map(name => assigned.get(name)));
    const choices = palette.filter(color => !avoid.has(color));
    const sample = choices[Math.floor(random() * choices.length)]!;
    assigned.set(pane.name, sample);
    return { ...pane, sample };
  });
  return { ...picture, panes };
}

// Leave five large targets in a nearly finished picture for first-time players.
const starters = {
  star: ["Star", "Door", "Tall house", "Right roof", "Left house"],
  sheep: ["Sun", "Fleece", "Fluffy curls", "High hill", "Morning sky"],
  boat: ["Sun", "Large sail", "Small sail", "Boat", "Near wave"],
};

function quickTarget(picture: Picture, pane: Pane) {
  return picture.panel ? pane.quick : starters[picture.detail].includes(pane.name);
}

// A paint's position in this list is its number. Keep the original sample
// for painting, and use the starting targets so numbers never shift mid-game.
export function windowPalette(picture: Picture, mode: Coloring) {
  const palette = colors.map((_, i) => i);
  if (mode === "free") return palette;
  const targets = mode === "quick" ? picture.panes.filter(p => quickTarget(picture, p)) : picture.panes;
  const used = new Set(targets.map(p => p.sample));
  return palette.filter(sample => used.has(sample));
}

export function startDrawing(picture: Picture, mode: Coloring, previous?: Drawing): Drawing {
  const drawing = clearWindow(picture.panes.length, previous);
  if (mode === "quick") {
    drawing.panes = picture.panes.map(p => quickTarget(picture, p) ? null : p.sample);
  }
  return drawing;
}

export function matchNumber(picture: Picture, drawing: Drawing, index: number, brush: Paint) {
  if (brush === null || drawing.panes[index] !== null || picture.panes[index]?.sample !== brush) return drawing;
  return paintPane(drawing, index, brush);
}

export function firstOpen(picture: Picture, drawing: Drawing, brush?: Paint) {
  return picture.panes.findIndex((pane, i) =>
    drawing.panes[i] === null && (brush === undefined || pane.sample === brush));
}
