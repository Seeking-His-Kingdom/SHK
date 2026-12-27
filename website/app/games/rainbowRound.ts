// Outside to inside. Paint indices refer to the symbols in A Window of Light.
export const bands = [
  { name: "Red", paint: 2 },
  { name: "Orange", paint: 1 },
  { name: "Yellow", paint: 0 },
  { name: "Green", paint: 6 },
  { name: "Blue", paint: 4 },
  { name: "Indigo", paint: 5 },
  { name: "Violet", paint: 3 },
] as const;

export type Rainbow = {
  paints: number[];
  filled: number;
  misses: number;
  lastMiss?: number;
  hint: boolean;
};

export function newRainbow(previous?: Rainbow, random = Math.random): Rainbow {
  // Keep the first palette consistent on direct visits. Shuffle only on replay.
  const paints = [0, 3, 5, 2, 4, 1, 6];
  if (previous) {
    for (let i = paints.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [paints[i], paints[j]] = [paints[j]!, paints[i]!];
    }
    if (paints.every((id, i) => id === previous.paints[i])) paints.push(paints.shift()!);
  }
  return { paints, filled: 0, misses: 0, hint: false };
}

export function colorBand(round: Rainbow, id: number): Rainbow {
  if (!bands[id] || id < round.filled) return round;
  if (id !== round.filled) {
    const misses = round.misses + 1;
    return { ...round, misses, lastMiss: id, hint: round.hint || misses >= 2 };
  }
  return { paints: round.paints, filled: round.filled + 1, misses: 0, hint: false };
}

export const sky = { width: 600, height: 432, cx: 300, cy: 302, step: 27, outer: 267 };

// The entire sky through the ends of the rainbow is one forgiving drop area.
// Releasing over the water, the palette or outside the picture cancels the drag.
export function overRainbow(x: number, y: number) {
  return x >= 0 && x <= sky.width && y >= 0 && y <= sky.cy + sky.step;
}
