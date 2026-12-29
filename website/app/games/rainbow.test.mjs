import assert from "node:assert/strict";
import test from "node:test";
import { bands, changeOrder, colorBand, nearBand, newRainbow, overRainbow, placePaint, sky } from "./rainbowRound.ts";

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

test("random play gives each color once, keeps the mode on replay and can switch without losing paint", () => {
  const guided = newRainbow();
  assert.equal(guided.mode, "In Order");
  for (const random of [() => 0, () => .24, () => .999]) {
    let r = changeOrder(guided, "Random Order", random);
    assert.notDeepEqual(r.order, guided.order);
    assert.deepEqual([...r.order].sort(), guided.order);
    for (let i = 0; i < bands.length; i++) {
      const id = r.order[i];
      const y = sky.cy - sky.outer + id * sky.step;
      const missed = placePaint(r, sky.cx, id < 3 ? y + 90 : y - 80);
      assert.equal(missed.filled, i);
      assert.equal(missed.misses, 1);
      assert.equal(placePaint(missed, sky.cx, sky.height), missed);
      assert.equal(placePaint(missed, sky.cx, y + 60).hint, true);
      const switched = changeOrder(missed, "In Order");
      assert.deepEqual(switched.order.slice(0, i), r.order.slice(0, i));
      assert.deepEqual(switched.order.slice(i), guided.order.filter(n => !r.order.slice(0, i).includes(n)));
      assert.equal(switched.misses, 0);
      r = placePaint(missed, sky.cx, y);
      assert.equal(r.filled, i + 1);
      assert.equal(r.misses, 0);
      assert.equal(colorBand(r, id), r);
    }
    assert.equal(placePaint(r, 300, 40), r);
    const replay = newRainbow(r, random);
    assert.equal(replay.filled, 0);
    assert.equal(replay.mode, "Random Order");
    assert.equal(replay.hint, false);
  }
});

test("random placement forgives both edges of every arc, but asks for another try several colors away", () => {
  let r = changeOrder(newRainbow(), "Random Order", () => .5);
  for (const id of r.order) {
    const radius = sky.outer - id * sky.step;
    for (const delta of [-24, 0, 24]) {
      for (let angle = 0; angle <= 180; angle++) {
        const radians = angle * Math.PI / 180;
        assert(nearBand(r, sky.cx + (radius + delta) * Math.cos(radians), sky.cy - (radius + delta) * Math.sin(radians)));
      }
    }
    assert(nearBand(r, sky.cx - radius, sky.cy + 21));
    assert(nearBand(r, sky.cx + radius, sky.cy + 21));
    assert(!nearBand(r, sky.cx, sky.cy - radius + 50));
    assert(nearBand({ ...r, misses: 1 }, sky.cx, sky.cy - radius + 32));
    assert(!nearBand(r, sky.cx, sky.height));
    r = colorBand(r, id);
  }
});
