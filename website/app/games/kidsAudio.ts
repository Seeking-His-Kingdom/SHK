export type Clip = "pop" | "retry" | "paint" | "round" | "finish";
type InstrumentSound = (context: AudioContext) => AudioBuffer;
export type Cue = Clip | InstrumentSound | { live: InstrumentSound };

export function celebration(last: boolean): Clip {
  return last ? "finish" : "round";
}

// Feedback and examples use one voice. Free play lets a few short notes
// overlap. All voices stop together on mute, mode changes and hidden tabs.
export function makePlayer(context: AudioContext, load: (clip: Clip) => Promise<AudioBuffer>, failed: () => void) {
  const buffers = new Map<Clip, Promise<AudioBuffer>>();
  const voices = new Set<AudioBufferSourceNode>();
  let generation = 0;

  function get(clip: Clip) {
    const cached = buffers.get(clip);
    if (cached) return cached;
    const decoded = load(clip);
    buffers.set(clip, decoded);
    return decoded;
  }

  function stop() {
    generation++;
    for (const voice of voices) {
      voice.onended = null;
      voice.stop();
    }
    voices.clear();
  }

  function unlock() {
    if (context.state === "suspended") void context.resume().catch(failed);
  }

  async function play(cue: Cue, then?: Clip) {
    const live = typeof cue === "object";
    if (!live) stop();
    const ticket = generation;
    try {
      const data = typeof cue === "string" ? get(cue) : live ? cue.live(context) : cue(context);
      if (context.state === "suspended") await context.resume();
      const buffer = await data;
      if (ticket !== generation || context.state !== "running") return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      if (live) {
        if (voices.size >= 6) {
          const oldest = voices.values().next().value!;
          oldest.onended = null;
          oldest.stop();
          voices.delete(oldest);
        }
        const volume = context.createGain();
        volume.gain.value = .58;
        source.connect(volume);
        volume.connect(context.destination);
      } else {
        source.connect(context.destination);
      }
      source.onended = () => {
        if (generation !== ticket) return;
        voices.delete(source);
        if (then) void play(then);
      };
      voices.add(source);
      source.start();
    } catch {
      if (generation === ticket) failed();
    }
  }

  return {
    unlock, play, stop,
    close() {
      stop();
      void context.close().catch(() => {});
    },
  };
}
