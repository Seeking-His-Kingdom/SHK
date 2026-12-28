import { instruments } from "./joyRound.ts";

export const band = [...instruments, "Triangle", "Harp", "Wood block"] as const;
export const bars = ["C", "D", "E", "F", "G", "A", "B", "High C"] as const;
export type Pad = typeof band[number];
export type Voice = Pad | typeof bars[number];
const pitches = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99, A: 880, B: 987.77, "High C": 1046.5 };

// Individual, short sound effects. No microphone, downloads or music track.
export function strike(ctx: AudioContext, name: Voice) {
  const length = name === "Drum" || name === "Shakers" || name === "Wood block" ? .25 : .75;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  let previous = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate;
    const noise = Math.random() * 2 - 1;
    const attack = Math.min(1, t * 800);
    if (name === "Bell") {
      samples[i] = attack * Math.exp(-9 * t) * (.15 * Math.sin(4100 * t) + .06 * Math.sin(9730 * t));
    } else if (name === "Drum") {
      samples[i] = attack * Math.exp(-21 * t) * .47 * Math.sin(660 * t + 12 * (1 - Math.exp(-53 * t)))
        + .13 * noise * Math.exp(-110 * t);
    } else if (name === "Shakers") {
      const pulse = Math.exp(-1100 * (t - .055) ** 2) + .75 * Math.exp(-1600 * (t - .17) ** 2);
      samples[i] = .12 * pulse * (noise - previous);
    } else if (name === "Triangle") {
      samples[i] = attack * Math.exp(-6.8 * t) * (.07 * Math.sin(11600 * t) +
        .045 * Math.sin(16700 * t) + .035 * Math.sin(24860 * t));
    } else if (name === "Wood block") {
      samples[i] = attack * Math.exp(-40 * t) * (.31 * Math.sin(4310 * t) + .12 * Math.sin(9750 * t));
    } else if (name === "Harp") {
      const phase = 2 * Math.PI * 329.63 * t;
      samples[i] = attack * Math.exp(-6 * t) * (.24 * Math.sin(phase) +
        .11 * Math.sin(2 * phase) + .05 * Math.sin(3 * phase) + .09 * noise * Math.exp(-120 * t));
    } else {
      const phase = 2 * Math.PI * pitches[name] * t;
      samples[i] = attack * (.24 * Math.exp(-11 * t) * Math.sin(phase) +
        .075 * Math.exp(-36 * t) * Math.sin(3.98 * phase));
    }
    samples[i] = samples[i]! * Math.min(1, (samples.length - i - 1) / (.012 * ctx.sampleRate));
    previous = noise;
  }
  return buffer;
}
