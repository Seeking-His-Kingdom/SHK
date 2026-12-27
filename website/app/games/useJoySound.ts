import { useKidsSound } from "./KidsSounds";
import type { Clip } from "./kidsAudio";
import type { Instrument } from "./joyRound";

// Individual, short sound effects. No microphone, downloads or music track.
function strike(ctx: AudioContext, name: Instrument) {
  const length = name === "Bell" ? .6 : .25;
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
    } else {
      const pulse = Math.exp(-1100 * (t - .055) ** 2) + .75 * Math.exp(-1600 * (t - .17) ** 2);
      samples[i] = .12 * pulse * (noise - previous);
    }
    previous = noise;
  }
  return buffer;
}

export function useJoySound() {
  const { play } = useKidsSound();
  return {
    play,
    instrument(name: Instrument, after?: Clip) {
      play(ctx => strike(ctx, name), after);
    },
  };
}
