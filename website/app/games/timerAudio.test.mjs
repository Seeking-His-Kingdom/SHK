import { test } from "node:test";
import assert from "node:assert/strict";
import { warnings, scheduleWarnings, renderCue } from "./timerAudio.ts";
import { advance, clockDurations, defaultClocks, startMatch } from "./passphrase.ts";

test("quiz warnings use remaining time and skip both start and zero", () => {
  const cases = [
    [0, []], [5, []], [15, [10, 5]], [30, [15, 10, 5]],
    [45, [30, 15, 10, 5]], [60, [45, 30, 15, 10, 5]],
    [90, [60, 45, 30, 15, 10, 5]], [120, [90, 60, 45, 30, 15, 10, 5]],
    [155, [150, 120, 90, 60, 45, 30, 15, 10, 5]],
  ];
  for (const [duration, marks] of cases) {
    assert.deepEqual(warnings("warnings", duration), marks.map(n => n * 1000));
  }
});

test("two-minute quiz chimes get louder at ten and five without clipping", t => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
  const sounds = [];
  scheduleWarnings("warnings", 120, 121000, (cue, gain) => {
    assert.equal(cue, "chime");
    const samples = renderCue(cue, 48000, gain);
    const peak = samples.reduce((max, x) => Math.max(max, Math.abs(x)), 0);
    assert.ok(peak > 0 && peak < .31);
    sounds.push([Date.now(), gain, peak]);
  });
  for (let i = 0; i < 120; i++) t.mock.timers.tick(1000);
  assert.deepEqual(sounds.map(([at, gain]) => [at, gain]), [
    [31000, 1], [61000, 1], [76000, 1], [91000, 1], [106000, 1], [111000, 1.2], [116000, 1.4],
  ]);
  assert.ok(sounds[4][2] < sounds[5][2] && sounds[5][2] < sounds[6][2]);
});

test("the two Passphrase defaults are selectable and each duration has three equal stages", () => {
  assert.deepEqual(clockDurations, [15, 30, 45, 60, 90]);
  assert.deepEqual(defaultClocks, { shared: 30, individual: 15 });
  for (const duration of Object.values(defaultClocks)) assert.ok(clockDurations.includes(duration));
  for (const duration of clockDurations) {
    const third = duration / 3;
    const beats = warnings("passphrase", duration);
    assert.equal(beats.length, 7 * third);
    for (const [part, rate] of [1, 2, 4].entries()) {
      const start = (3 - part) * third * 1000;
      const stage = beats.filter(mark => mark <= start && mark > start - third * 1000);
      assert.deepEqual(stage, Array.from({ length: third * rate }, (_, i) => start - i * 1000 / rate));
    }
  }
});

test("Passphrase ticks keep a steady volume through all three speeds", t => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
  const beats = [];
  scheduleWarnings("passphrase", 30, 31000, (cue, gain) => {
    assert.equal(cue, "tick");
    assert.equal(gain, 1);
    beats.push(31000 - Date.now());
  });
  for (let i = 0; i < 120; i++) t.mock.timers.tick(250);
  assert.deepEqual(beats, warnings("passphrase", 30));
});

test("warnings follow the actual deadline and cancel on early completion", t => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
  const calls = [];
  const stop = scheduleWarnings("warnings", 30, 31000, cue => calls.push([cue, Date.now()]));
  for (const ms of [14999, 1, 5000]) t.mock.timers.tick(ms);
  assert.deepEqual(calls, [["chime", 16000], ["chime", 21000]]);
  stop();
  t.mock.timers.tick(10000);
  assert.equal(calls.length, 2);
});

test("time spent away never produces a burst of missed sounds", t => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
  const calls = [];
  scheduleWarnings("warnings", 30, 31000, cue => calls.push(cue));
  t.mock.timers.tick(23800);
  assert.deepEqual(calls, []);
  t.mock.timers.tick(1200);
  t.mock.timers.tick(5000);
  assert.deepEqual(calls, ["chime"]);
});

test("pause, skip and handoff preserve the shared clock and its pace", t => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
  const game = startMatch({ seconds: 30, shared: true, target: 5 }, ["Ruth", "Lydia"]);
  const first = advance(game, "reveal", Date.now());
  const pass = advance(advance(first, "skip", 1500), "correct", 2000);
  assert.equal(pass.deadline, first.deadline);
  const calls = [];
  const listen = state => scheduleWarnings("passphrase", 30, state.deadline, () => calls.push(Date.now()));
  const stop = listen(first);
  t.mock.timers.tick(20250);
  const paused = advance(pass, "pause", Date.now());
  stop();
  const before = calls.length;
  t.mock.timers.tick(11000);
  const resumed = advance(paused, "resume", Date.now());
  assert.equal(calls.length, before);
  const cancel = listen(resumed);
  t.mock.timers.tick(250);
  assert.equal(calls.at(-1) - calls.at(-2), 250);
  cancel();
});

test("short effects start and end quietly at common device sample rates", () => {
  for (const rate of [24000, 44100, 48000]) {
    for (const cue of ["tick", "chime", "end"]) {
      const samples = renderCue(cue, rate);
      assert.equal(samples[0], 0);
      assert.ok(Math.abs(samples.at(-1)) < .0002);
      assert.ok(samples.some(sample => sample > .06));
      assert.ok(samples.every(sample => Math.abs(sample) < .3));
    }
  }
});
