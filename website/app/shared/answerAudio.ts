export type AnswerCue = "correct" | "incorrect" | "complete";
export type AnswerFeedback = (correct: boolean, complete?: boolean) => void;

// A short glass tap, a lower wooden tap, and a longer ringing tap for a win.
// Generate only on demand, at the playback device's sample rate.
export function renderAnswerCue(cue: AnswerCue, rate: number) {
  const low = cue === "incorrect";
  const finish = cue === "complete";
  const duration = finish ? 0.42 : low ? 0.16 : 0.22;
  const pitch = low ? 285 : finish ? 960 : 810;
  const samples = new Float32Array(Math.ceil(duration * rate));
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const phase = 2 * Math.PI * pitch * t;
    const envelope = Math.min(1, t / 0.005, (duration - t) / 0.025) * Math.exp(-4 * t / duration);
    const tap = Math.sin(phase) + 0.26 * Math.sin(phase * 2.18) * Math.exp(-35 * t);
    const ring = finish ? 0.32 * Math.sin(phase * 1.008) + 0.18 * Math.sin(phase * 2.65) : 0;
    samples[i] = (low ? 0.14 : 0.1) * envelope * (tap + ring);
  }
  return samples;
}
