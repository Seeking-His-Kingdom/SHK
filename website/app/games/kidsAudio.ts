export type Clip = "pop" | "retry" | "paint" | "round" | "finish";
export type Cue = Clip | ((context: AudioContext) => AudioBuffer);

export function celebration(last: boolean): Clip {
  return last ? "finish" : "round";
}

// One voice per children's session. Superseded decodes, stopped instruments
// and hidden tabs must never start a late sound or a second celebration.
export function makePlayer(context: AudioContext, load: (clip: Clip) => Promise<AudioBuffer>, failed: () => void) {
  const buffers = new Map<Clip, Promise<AudioBuffer>>();
  let active: AudioBufferSourceNode | undefined;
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
    if (active) {
      active.onended = null;
      active.stop();
      active = undefined;
    }
  }

  function unlock() {
    if (context.state === "suspended") void context.resume().catch(failed);
  }

  async function play(cue: Cue, then?: Clip) {
    stop();
    const ticket = generation;
    try {
      const data = typeof cue === "string" ? get(cue) : cue(context);
      if (context.state === "suspended") await context.resume();
      const buffer = await data;
      if (ticket !== generation || context.state !== "running") return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      source.onended = () => {
        if (generation !== ticket) return;
        active = undefined;
        if (then) void play(then);
      };
      active = source;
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
