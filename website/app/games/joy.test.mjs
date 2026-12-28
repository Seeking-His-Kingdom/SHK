import assert from "node:assert/strict";
import test from "node:test";
import { band, bars, strike } from "./instruments.ts";
import { advanceCue, instruments, newPattern, repeatExample, tapInstrument } from "./joyRound.ts";

function watch(round) {
  for (let i = 0; i < 3; i++) {
    assert.equal(round.showing, i);
    assert.equal(tapInstrument(round, round.pattern[round.matched]), round);
    assert.equal(repeatExample(round), round);
    round = advanceCue(round);
  }
  assert.equal(round.showing, null);
  return round;
}

test("three instruments demonstrated left to right, then fresh three-tap patterns", () => {
  const first = newPattern();
  assert.deepEqual(first.pattern, instruments);
  for (let i = 0; i < 11; i++) {
    const second = newPattern(first, undefined, () => i / 11);
    for (let j = 0; j < 10; j++) {
      const third = newPattern(second, first, () => j / 10);
      assert.equal(new Set([first, second, third].map(b => b.pattern.join())).size, 3);
      for (const { pattern } of [second, third]) {
        assert.equal(pattern.length, 3);
        assert.ok(pattern.every((name, k) => instruments.includes(name) && name !== pattern[k - 1]));
      }
      assert.notDeepEqual(newPattern(third).pattern, third.pattern);
    }
  }
});

test("the example never counts as taps, and replay and retries keep correct taps", () => {
  let board = watch(newPattern());
  board = tapInstrument(board, "Drum");
  board = tapInstrument(board, "Shakers");
  assert.equal(board.matched, 1);
  assert.equal(board.hint, false);
  board = tapInstrument(board, "Drum");
  assert.equal(board.hint, true);
  const replay = watch(repeatExample(board));
  assert.equal(replay.pattern, board.pattern);
  assert.equal(replay.matched, 1);
  assert.equal(replay.missed, undefined);
  board = tapInstrument(replay, "Bell");
  assert.equal(board.hint, false);
  board = tapInstrument(board, "Shakers");
  assert.equal(board.matched, 3);
  assert.equal(repeatExample(board), board);
  assert.equal(tapInstrument(board, "Bell"), board);
});

test("every generated pattern can be completed, including a return to the first instrument", () => {
  for (let i = 0; i < 11; i++) {
    const board = watch(newPattern(newPattern(), undefined, () => i / 11));
    const done = board.pattern.reduce(tapInstrument, board);
    assert.equal(done.matched, 3);
    assert.equal(done.missed, undefined);
  }
});

test("free play gives each pad and xylophone key a distinct, short sound without changing Copy Me", () => {
  assert.deepEqual(band.slice(0, 3), ["Drum", "Bell", "Shakers"]);
  assert.equal(band.length, 6);
  assert.equal(bars.length, 8);
  const context = {
    sampleRate: 44100,
    createBuffer(channels, length) {
      assert.equal(channels, 1);
      const data = new Float32Array(length);
      return { getChannelData: () => data };
    },
  };
  const signatures = new Set();
  for (const name of [...band, ...bars]) {
    const samples = strike(context, name).getChannelData(0);
    assert(samples.length <= context.sampleRate);
    assert(samples.every(s => Math.abs(s) < 1));
    assert(samples.some(s => Math.abs(s) > .04));
    assert(Math.abs(samples.at(-1)) < .001);
    signatures.add(samples.slice(1, 36).join(","));
  }
  assert.equal(signatures.size, band.length + bars.length);
});
