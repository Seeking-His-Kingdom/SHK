import { useKidsSound } from "./KidsSounds";
import type { Clip } from "./kidsAudio";
import type { Instrument } from "./joyRound";

import { strike, type Voice } from "./instruments";

const sounds = new WeakMap<AudioContext, Map<Voice, AudioBuffer>>();

function sample(ctx: AudioContext, name: Voice) {
  let bank = sounds.get(ctx);
  if (!bank) {
    bank = new Map();
    sounds.set(ctx, bank);
  }
  if (!bank.has(name)) bank.set(name, strike(ctx, name));
  return bank.get(name)!;
}

export function useJoySound() {
  const { play } = useKidsSound();
  return {
    play,
    instrument(name: Instrument, after?: Clip) {
      play(ctx => sample(ctx, name), after);
    },
    tap(name: Voice) {
      play({ live: ctx => sample(ctx, name) });
    },
  };
}
