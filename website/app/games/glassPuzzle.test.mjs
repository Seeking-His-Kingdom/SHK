import assert from "node:assert/strict";
import test from "node:test";
import { pictures } from "./glassScenes.ts";
import { dealPieces, fitPiece, fitsAt, pieceHint, puzzleDrop, puzzlePicture, selectPiece } from "./glassPuzzle.ts";

for (const picture of pictures.map(puzzlePicture)) {
  test(picture.name + " fills all openings once and refills just the used slot", () => {
    let game = dealPieces(picture, () => .42);
    assert.equal(game.tray.length, 3);
    for (let i = 0; i < picture.panes.length; i++) {
      const piece = game.tray.findLast(p => p !== null);
      const slot = game.tray.indexOf(piece);
      const next = fitPiece(game, piece, true);
      assert.deepEqual(next.tray, game.tray.with(slot, game.waiting[0] ?? null));
      assert.equal(fitPiece(next, piece, true), next);
      assert.equal(next.placed.length, i + 1);
      game = next;
    }
    assert.deepEqual(new Set(game.placed), new Set(picture.panes.keys()));
    assert.deepEqual(game.tray, [null, null, null]);
    assert.equal(pieceHint(game), game);
  });
}

test("a hint or a miss keeps the piece available and a new choice clears the hint", () => {
  const game = dealPieces(pictures[0]);
  const [first, second] = game.tray;
  assert.equal(pieceHint(game).selected, first);
  const selected = selectPiece(game, second);
  assert.equal(pieceHint(selected).selected, second);
  const retry = fitPiece(selected, second, false);
  assert.equal(retry.retry && retry.hint, true);
  assert.deepEqual(retry.placed, []);
  assert.deepEqual(retry.tray, game.tray);
  assert.equal(selectPiece(retry, first).hint, false);
  assert.equal(fitPiece(retry, second, true).selected, null);
  assert.equal(selectPiece(game, game.waiting[0]), game);
});

test("matching gives a fingertip margin at different scales without wrapping across edges", () => {
  const map = new Uint8Array(360 * 400);
  map[360 * 120] = 2;
  for (const scale of [.5, 1, 1.25]) {
    assert.equal(fitsAt(map, 1, -14 / scale, 120, scale), true);
    assert.equal(fitsAt(map, 1, 16 / scale, 120, scale), false);
    assert.equal(fitsAt(map, 1, 359, 119, scale), false);
    assert.equal(fitsAt(map, 0, 0, 120, scale), false);
  }
});

test("the floating piece can reach the bottom edge while the pointer is below the frame", () => {
  const map = new Uint8Array(360 * 400);
  map[390 * 360 + 180] = 1;
  const glass = { map, bounds: [{ left: 143, right: 216, top: 381, bottom: 399 }] };
  for (const scale of [.5, .75, 1]) {
    const rect = { left: 25, top: 40, width: 398 * scale, height: 438 * scale };
    const x = rect.left + 199 * scale, y = rect.top + 409 * scale;
    const lift = 56;
    const hit = { inside: true, fits: true };
    assert.deepEqual(puzzleDrop(glass, 0, rect, x, y + lift, lift), hit);
    assert.deepEqual(puzzleDrop(glass, 0, rect, x, y, lift), hit);
    assert.deepEqual(puzzleDrop(glass, 0, rect, x, y), hit);
    assert.deepEqual(puzzleDrop(glass, 0, rect, x + 60, y + lift, lift), { inside: true, fits: false });
    assert.deepEqual(puzzleDrop(glass, 0, rect, x, y + lift), { inside: false, fits: false });
    assert.deepEqual(puzzleDrop(glass, 0, rect, x, y + lift + 80, lift), { inside: false, fits: false });
  }
});

test("lining up a curved piece works even when its center falls in a cutout", () => {
  const map = new Uint8Array(360 * 400);
  map[60 * 360 + 30] = 1;
  const glass = { map, bounds: [{ left: 30, right: 129, top: 60, bottom: 159 }] };
  const rect = { left: 0, top: 0, width: 398, height: 438 };
  assert.equal(puzzleDrop(glass, 0, rect, 99, 169, 40).fits, true);
  assert.equal(puzzleDrop(glass, 0, rect, 99, 129).fits, false);
});
