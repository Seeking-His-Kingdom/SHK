import assert from "node:assert/strict";
import test from "node:test";
import { renderAnswerCue } from "../shared/answerAudio.ts";

for (const rate of [22050, 44100, 48000, 96000]) {
  test("answer effects are distinct, brief and tapered at " + rate + " Hz", () => {
    const lengths = new Set();
    for (const cue of ["correct", "incorrect", "complete"]) {
      const samples = renderAnswerCue(cue, rate);
      lengths.add(samples.length);
      assert.ok(samples.length >= rate * 0.1 && samples.length <= rate * 0.45);
      assert.ok(Math.abs(samples[0]) < 0.001 && Math.abs(samples.at(-1)) < 0.001);
      assert.ok(samples.every(sample => Math.abs(sample) < 0.2));
      assert.ok(samples.some(sample => Math.abs(sample) > 0.05));
    }
    assert.equal(lengths.size, 3);
  });
}
