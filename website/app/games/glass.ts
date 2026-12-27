export const colors = [
  { name: "Gold", motif: "stars", bright: "#ffca28", soft: "#ffe07e" },
  { name: "Orange", motif: "rings", bright: "#ff8229", soft: "#ffb46a" },
  { name: "Red", motif: "hearts", bright: "#ed3654", soft: "#ff8992" },
  { name: "Purple", motif: "diamonds", bright: "#9351e3", soft: "#c498f7" },
  { name: "Blue", motif: "waves", bright: "#2266d5", soft: "#719bfb" },
  { name: "Turquoise", motif: "dots", bright: "#0ccacb", soft: "#69e4e2" },
  { name: "Green", motif: "leaves", bright: "#49b84b", soft: "#98df7a" },
  { name: "Pink", motif: "stripes", bright: "#ed5fa4", soft: "#ffacd0" },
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
