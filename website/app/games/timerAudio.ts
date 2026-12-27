export type TimerStyle = "passphrase" | "warnings";
type Cue = "tick" | "chime" | "end";

// Milliseconds remaining, in playback order. Anchor every beat to the game
// deadline so a delayed callback or a pause can't move the speed changes.
export function warnings(style: TimerStyle, seconds: number) {
  const duration = seconds * 1000;
  const beats: number[] = [];
  if (style === "warnings") {
    // Count back from zero, excluding the start and the separate time-up tone.
    let left = 5;
    while (left < seconds) {
      beats.push(left * 1000);
      left += left < 15 ? 5 : left < 60 ? 15 : 30;
    }
    return beats.reverse();
  }

  for (const [phase, interval] of [1000, 500, 250].entries()) {
    const start = duration * (3 - phase) / 3;
    const end = duration * (2 - phase) / 3;
    // Keep a short fractional phase from squeezing two ticks together.
    for (let time = start; time > end + interval / 2; time -= interval) {
      beats.push(Math.round(time));
    }
  }
  return beats;
}

export function scheduleWarnings(style: TimerStyle, seconds: number, deadline: number,
  play: (cue: Cue, gain: number) => void) {
  const beats = warnings(style, seconds);
  let index = 0;
  const initial = deadline - Date.now();
  // Resuming in the middle of a phase should not repeat its preceding beat.
  if (initial < seconds * 1000 - 100) {
    while (index < beats.length && beats[index]! > initial) index++;
  }
  let timer: ReturnType<typeof setTimeout>;
  function next() {
    const left = deadline - Date.now();
    if (left <= 0) return;
    // Skip missed cues instead of playing a burst after the tab was busy.
    while (index < beats.length && beats[index]! > left + 100) index++;
    if (index === beats.length) return;
    if (beats[index]! >= left) {
      // Use the scheduled mark so callback jitter can't change the volume.
      const mark = beats[index]!;
      if (style === "passphrase") play("tick", 1);
      else play("chime", mark === 5000 ? 1.4 : mark === 10000 ? 1.2 : 1);
      index++;
    }
    if (index < beats.length) timer = setTimeout(next, left - beats[index]!);
  }
  next();
  return () => clearTimeout(timer);
}

// Short local sound effects. A wooden click, a light bell, and a lower,
// sustained end signal share a soft onset and a taper to silence.
export function renderCue(cue: Cue, rate: number, gain = 1) {
  const length = cue === "tick" ? .06 : cue === "chime" ? .42 : .6;
  const samples = new Float32Array(Math.ceil(rate * length));
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const phase = 2 * Math.PI * t;
    const edge = Math.min(1, t / (cue === "tick" ? .0015 : .006), (length - t) / .025);
    if (cue === "tick") {
      samples[i] = edge * Math.exp(-85 * t) * (.18 * Math.sin(1050 * phase) + .06 * Math.sin(1675 * phase));
    } else if (cue === "chime") {
      samples[i] = gain * edge * (.17 * Math.sin(880 * phase) * Math.exp(-8 * t)
        + .055 * Math.sin(1880 * phase) * Math.exp(-14 * t));
    } else {
      const tone = 440 * phase + 6 * (1 - Math.exp(-30 * t));
      samples[i] = edge * Math.exp(-2.4 * t) * (.21 * Math.sin(tone) + .055 * Math.sin(2 * tone));
    }
  }
  return samples;
}
