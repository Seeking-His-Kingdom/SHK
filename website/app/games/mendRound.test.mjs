import assert from "node:assert/strict";
import test from "node:test";
import { choose, dropHole, guide, mended, newRepair, shapes } from "./mendRound.ts";

const patch = shape => ({ kind: "patch", shape });
const hole = shape => ({ kind: "hole", shape });

test("three distinct nets, shuffled patches and a fresh, solvable replay", () => {
  for (const roll of [0, .41, .5, .75, .99999]) {
    const draw = () => roll;
    const first = newRepair();
    const second = newRepair(first, undefined, draw);
    const third = newRepair(second, first, draw);
    assert.deepEqual(new Set([...first.holes, ...second.holes]), new Set(shapes));
    assert.ok(third.holes.some(shape => first.holes.includes(shape)));
    assert.ok(third.holes.some(shape => second.holes.includes(shape)));
    for (let net of [first, second, third, newRepair(third, undefined, draw)]) {
      assert.equal(new Set(net.holes).size, 3);
      assert.deepEqual(new Set(net.patches), new Set(net.holes));
      assert.ok(net.patches.every((shape, i) => net.holes[i] !== shape));
      for (let i = 0; i < 3; i++) {
        assert.equal(mended(net), false);
        const start = guide(net);
        net = choose(net, start);
        net = choose(net, guide(net));
        assert.equal(net.sewn.length, i + 1);
        assert.equal(choose(net, start), net);
      }
      assert.ok(mended(net));
      assert.equal(guide(net), undefined);
    }
  }
});

test("a miss preserves the selection, the guide and previous repairs in either order", () => {
  for (const [a,b] of [[patch,hole],[hole,patch]]) {
    let net = choose(choose(newRepair(), a("triangle")), b("triangle"));
    net = choose({ ...net, hint: true }, a("square"));
    net = choose(net, b("circle"));
    assert.equal(net.hint, true);
    assert.deepEqual(net.retry, b("circle"));
    assert.deepEqual(net.picked, a("square"));
    assert.deepEqual(guide(net), b("square"));
    assert.deepEqual(net.sewn, ["triangle"]);
    assert.equal(choose(net, a("triangle")), net);
    assert.equal(choose(net, b("heart")), net);
    assert.equal(choose(net, a("square")).picked, undefined);
    assert.deepEqual(choose(net, a("circle")).picked, a("circle"));
    net = choose(net, b("square"));
    assert.deepEqual(net.sewn, ["triangle","square"]);
    assert.equal(net.retry, undefined);
    assert.equal(net.hint, undefined);
  }
});

test("near-edge drops use the closest hole and distant drops cancel", () => {
  const boxes = [0, 72, 144].map(left => ({ left, top: 12, width: 60, height: 60 }));
  assert.equal(dropHole(-10, 40, boxes), 0);
  assert.equal(dropHole(65, 40, boxes), 0);
  assert.equal(dropHole(68, 40, boxes), 1);
  assert.equal(dropHole(163, 83, boxes), 2);
  assert.equal(dropHole(177, 135, boxes), -1);
});
