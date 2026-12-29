// Outside to inside. Paint indices refer to the symbols in Windows of Light.
export const bands = [
  { name: "Red", paint: 2 },
  { name: "Orange", paint: 1 },
  { name: "Yellow", paint: 0 },
  { name: "Green", paint: 6 },
  { name: "Blue", paint: 4 },
  { name: "Indigo", paint: 5 },
  { name: "Violet", paint: 3 },
] as const;

export type RainbowMode = "In Order" | "Random Order";

export type Rainbow = {
  mode: RainbowMode;
  // The first 'filled' entries are painted. The next is the current color.
  order: number[];
  paints: number[];
  filled: number;
  misses: number;
  lastMiss?: number;
  hint: boolean;
};

function shuffle(ids: number[], random: () => number) {
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }
}

export function changeOrder(round: Rainbow, mode: RainbowMode, random = Math.random): Rainbow {
  if (mode === round.mode || round.filled === bands.length) return round;
  const painted = round.order.slice(0, round.filled);
  const remaining = round.order.slice(round.filled).sort((a, b) => a - b);
  if (mode === "Random Order") {
    shuffle(remaining, random);
    // Always give a different sequence from the guided game when possible.
    if (remaining.every((id, i) => id === round.order[round.filled + i])) remaining.push(remaining.shift()!);
  }
  return { mode, order: [...painted, ...remaining], paints: round.paints, filled: round.filled, misses: 0, hint: false };
}

export function newRainbow(previous?: Rainbow, random = Math.random): Rainbow {
  // Keep the first palette consistent on direct visits. Shuffle only on replay.
  const paints = [0, 3, 5, 2, 4, 1, 6];
  if (previous) {
    shuffle(paints, random);
    if (paints.every((id, i) => id === previous.paints[i])) paints.push(paints.shift()!);
  }
  const order = bands.map((_, i) => i);
  const fresh: Rainbow = { mode: "In Order", order, paints, filled: 0, misses: 0, hint: false };
  return changeOrder(fresh, previous?.mode ?? "In Order", random);
}

function retry(round: Rainbow, lastMiss?: number): Rainbow {
  const misses = round.misses + 1;
  return { ...round, misses, lastMiss, hint: round.hint || misses >= 2 };
}

export function colorBand(round: Rainbow, id: number): Rainbow {
  if (!bands[id] || round.order.indexOf(id) < round.filled) return round;
  if (id !== round.order[round.filled]) return retry(round, id);
  return { ...round, filled: round.filled + 1, misses: 0, lastMiss: undefined, hint: false };
}

export const sky = { width: 600, height: 432, cx: 300, cy: 302, step: 27, outer: 267 };

// In Order: the entire sky through the ends of the rainbow is one forgiving drop area.
// Releasing over the water, the palette or outside the picture cancels the drag.
export function overRainbow(x: number, y: number) {
  return x >= 0 && x <= sky.width && y >= 0 && y <= sky.cy + sky.step;
}

// Measure distance to the whole semicircle, including its two endpoints.
// Allow nearly a band on either side, widening to a full neighbor after a miss.
export function nearBand(round: Rainbow, x: number, y: number) {
  const id = round.order[round.filled];
  if (id === undefined || !overRainbow(x, y)) return false;
  const radius = sky.outer - id * sky.step;
  const dx = Math.abs(x - sky.cx);
  const dy = sky.cy - y;
  const distance = dy < 0 ? Math.hypot(dx - radius, dy) : Math.abs(Math.hypot(dx, dy) - radius);
  return distance <= sky.step * (round.hint || round.misses ? 1.45 : .95);
}

export function placePaint(round: Rainbow, x: number, y: number): Rainbow {
  const id = round.order[round.filled];
  if (round.mode !== "Random Order" || id === undefined || !overRainbow(x, y)) return round;
  return nearBand(round, x, y) ? colorBand(round, id) : retry(round);
}
