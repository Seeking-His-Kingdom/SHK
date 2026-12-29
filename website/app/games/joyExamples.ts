import type { Voice } from "./instruments";

export type Beat = readonly [voice: Voice, ms: number];
export type Example = {
  name: string;
  beats: readonly Beat[];
};

// Original tap patterns. Use the exact pads available to the child, one at a time.
export const examples = [
  { name: "Xylophone", beats: [
    ["C", 640], ["E", 640], ["A", 960], ["G", 480], ["E", 480], ["C", 960],
  ] },
  { name: "Drum and shakers", beats: [
    ["Drum", 720], ["Shakers", 480], ["Drum", 720], ["Shakers", 480], ["Drum", 480], ["Shakers", 960],
  ] },
  { name: "Little band", beats: [
    ["Harp", 720], ["Wood block", 480], ["Bell", 720], ["Harp", 720], ["Drum", 480], ["Triangle", 960],
  ] },
] as const satisfies readonly Example[];

export type Playback = { example: Example; index: number | null };

export function toggleExample(previous: Playback | null, example: Example): Playback {
  const playing = previous?.example === example && previous.index !== null;
  return { example, index: playing ? null : 0 };
}

export function nextBeat(previous: Playback): Playback {
  const { index, example } = previous;
  if (index === null) return previous;
  return { example, index: index + 1 < example.beats.length ? index + 1 : null };
}
