import assert from "node:assert/strict";
import test from "node:test";
import { chooseHome, dropHome, habitats, newScene } from "./homesRound.ts";
import { animalSets, prehistoric } from "./animalSets.ts";
import { animals } from "./arkRound.ts";
import { boardsPerGame } from "./children.ts";

test("the opening demonstration is stable across server and browser renders", () => {
  const first = newScene(undefined, undefined, () => 0);
  assert.deepEqual(first, newScene(undefined, undefined, () => .999));
  assert.equal(first.animals[first.order[0]], "Lion");
});

test("each session avoids repeats and changes the order between scenes", () => {
  for (const random of [() => 0, () => .9999, Math.random]) {
    const seen = new Set();
    let previous, earlier;
    for (let i = 0; i < boardsPerGame; i++) {
      const board = newScene(previous, earlier, random);
      assert.deepEqual(new Set(board.order), new Set(habitats));
      assert.notDeepEqual(board.order, previous?.order);
      assert.equal(board.placed, 0);
      for (const key of board.order) {
        const animal = board.animals[key];
        assert.ok(animalSets.some(set => set[key] === animal));
        assert(!seen.has(animal));
        seen.add(animal);
      }
      earlier = previous;
      previous = board;
    }
    assert.equal(seen.size, 9);
  }
});

test("the prehistoric trio appears together right after the opening demonstration", () => {
  const first = newScene();
  const second = newScene(first);
  assert.deepEqual(second.animals, { Land: "Brachiosaurus", Sky: "Pterodactyl", Sea: "Mosasaurus" });
});

test("replays cover all seven trios and keep prehistoric animals together across resets", () => {
  assert.deepEqual(animals, animalSets.map(set => set.Land));
  const all = animalSets.flatMap(set => Object.values(set));
  assert.equal(new Set(all).size, 21);
  for (const random of [() => 0, () => .999, Math.random]) {
    const seen = new Set();
    let previous, earlier;
    for (let i = 0; i < animalSets.length * boardsPerGame; i++) {
      if (i % boardsPerGame === 0) earlier = undefined;
      let board = newScene(previous, earlier, random);
      const trio = Object.values(prehistoric);
      const count = Object.values(board.animals).filter(a => trio.includes(a)).length;
      assert.ok(count === 0 || count === 3);
      for (const h of board.order) {
        const a = board.animals[h];
        assert.notEqual(a, previous?.animals[h]);
        assert.notEqual(a, earlier?.animals[h]);
        seen.add(a);
        board = chooseHome(board, h);
      }
      assert.equal(board.placed, 3);
      if ((i + 1) % animalSets.length === 0) {
        assert.deepEqual(seen, new Set(all));
        seen.clear();
      }
      earlier = previous;
      previous = board;
    }
  }
});

test("misses preserve placed animals and hints, each correct choice clears both cues", () => {
  let round = newScene();
  for (const [i, home] of round.order.entries()) {
    for (const wrong of habitats.filter(h => h !== home)) {
      const retry = chooseHome({ ...round, hint: true }, wrong);
      assert.equal(retry.missed, wrong);
      assert.equal(retry.placed, i);
      assert.equal(retry.hint, true);
      assert.deepEqual(retry.animals, round.animals);
      round = retry;
    }
    round = chooseHome(round, home);
    assert.equal(round.missed, undefined);
    assert.equal(round.hint, undefined);
    assert.equal(round.placed, i + 1);
  }
  for (const home of habitats) assert.equal(chooseHome(round, home), round);
  const replay = newScene(round);
  assert.equal(replay.placed, 0);
  assert.notDeepEqual(replay.order, round.order);
});

test("the whole scene accepts drops, with a neutral starting circle and safe outside release", () => {
  for (const [x,y] of [[.5,.46],[.38,.46],[.5,.35],[.5,.6],[-.05,.5],[1.2,.8],[.9,1.03],[.2,-.1]]) {
    assert.equal(dropHome(x,y), undefined);
  }
  for (const x of [0,.1,.25,.5,.75,.9,1]) {
    assert.equal(dropHome(x, .17), "Sky");
    assert.equal(dropHome(x, .76), x < .5 ? "Land" : "Sea");
  }
  assert.equal(dropHome(.2,.43), "Land");
  assert.equal(dropHome(.8,.43), "Sea");
});

test("the neutral circle tracks the shorter side without swallowing nearby habitat drops", () => {
  for (const [w,h] of [[390,780],[768,960],[820,820],[1024,710],[844,300]]) {
    const side = Math.min(w,h);
    assert.equal(dropHome(.5 + .14*side/w, .46, w/h), undefined);
    assert.equal(dropHome(.5, .46 - .14*side/h, w/h), undefined);
    assert.equal(dropHome(.5 - .16*side/w, .46, w/h), "Land");
    assert.equal(dropHome(.5 + .16*side/w, .46, w/h), "Sea");
    assert.equal(dropHome(.5, .46 - .16*side/h, w/h), "Sky");
  }
});
