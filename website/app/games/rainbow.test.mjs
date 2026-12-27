import assert from "node:assert/strict";
import test from "node:test";
import { bands, colorBand, newRainbow, overRainbow, sky } from "./rainbowRound.ts";

test("seven distinct pictures guide one band at a time from red to violet", () => {
  assert.deepEqual(bands.map(b => b.name), ["Red", "Orange", "Yellow", "Green", "Blue", "Indigo", "Violet"]);
  assert.equal(new Set(bands.map(b => b.paint)).size, 7);
  let round = newRainbow();
  assert.deepEqual(round, newRainbow());
  assert.deepEqual(round.paints.slice().sort(), [0,1,2,3,4,5,6]);
  for (let i = 0; i < bands.length; i++) {
    for (const paint of round.paints) {
      const attempt = colorBand(round, paint);
      assert.equal(attempt.filled, i + Number(i === paint));
      if (paint < i) assert.equal(attempt, round);
    }
    round = colorBand(round, i);
  }
  for (const paint of round.paints) assert.equal(colorBand(round, paint), round);
});

test("two misses on one band reveal the matching paint until a correct choice", () => {
  let r = colorBand(newRainbow(), 0);
  r = colorBand(r, 4);
  assert.equal(r.filled, 1);
  assert.equal(r.misses, 1);
  assert.equal(r.lastMiss, 4);
  assert.equal(r.hint, false);
  r = colorBand(r, 5);
  assert.equal(r.hint, true);
  assert.equal(r.filled, 1);
  assert.equal(colorBand(r, 6).hint, true);
  r = colorBand(r, 1);
  assert.equal(r.filled, 2);
  assert.equal(r.hint, false);
  assert.equal(r.lastMiss, undefined);
  assert.equal(r.misses, 0);
  assert.equal(colorBand({ ...r, hint: true }, 6).hint, true);
});

test("every part of every arc and its edges accept a drop, regardless of the current band", () => {
  for (let i = 0; i < bands.length; i++) {
    for (const delta of [-18, 0, 18]) {
      const r = sky.outer - i * sky.step + delta;
      for (let degrees = 0; degrees <= 180; degrees++) {
        const a = degrees * Math.PI / 180;
        assert(overRainbow(sky.cx + r * Math.cos(a), sky.cy - r * Math.sin(a)));
      }
    }
  }
  assert(overRainbow(sky.cx, sky.cy));
  for (const [x, y] of [[-1,200],[601,200],[300,-1],[300,400],[300,600]]) {
    assert.equal(overRainbow(x, y), false);
  }
});

test("replay shuffles the palette without changing the guided order or retaining hints", () => {
  const previous = { ...newRainbow(), filled: 7, hint: true };
  const replay = newRainbow(previous, () => .999);
  assert.notDeepEqual(replay.paints, previous.paints);
  assert.deepEqual(replay.paints.slice().sort(), previous.paints.slice().sort());
  assert.equal(replay.filled, 0);
  assert.equal(replay.hint, false);
  assert.equal(colorBand(replay, 0).filled, 1);
});
