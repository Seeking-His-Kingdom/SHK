import assert from "node:assert/strict";
import test from "node:test";
import { absent, palette, parts, randomOutfit, starter, wardrobe } from "./wardrobe.ts";

function check(outfit) {
  assert.deepEqual(Object.keys(outfit), parts);
  for (const p of parts) {
    assert(wardrobe[p][outfit[p].style]);
    assert(palette[outfit[p].color]);
    if (p === "tunic" || p === "shoes") assert.equal(absent(p, outfit[p].style), false);
  }
}

test("starting outfits are independent and resetting restores a fresh set of clothes", () => {
  const girl = starter("Girl"), boy = starter("Boy");
  check(girl);
  check(boy);
  assert.notDeepEqual(girl, boy);
  girl.hat.style = 3;
  assert.equal(absent("hat", boy.hat.style), true);
  assert.equal(absent("hat", starter("Girl").hat.style), true);
  assert.equal(absent("coat", girl.coat.style), true);
  assert.equal(absent("coat", boy.coat.style), false);
});

test("all style and color combinations are reachable and keep a tunic and shoes", () => {
  for (const part of parts) {
    for (const style of wardrobe[part].keys()) {
      for (const color of palette.keys()) {
        let nextStyle = true;
        const outfit = randomOutfit(() => {
          const n = nextStyle ? style / wardrobe[part].length : color / palette.length;
          nextStyle = !nextStyle;
          return n;
        });
        check(outfit);
        assert.deepEqual(outfit[part], { style, color });
      }
    }
  }
  check(randomOutfit(() => 1 - Number.EPSILON));
});
