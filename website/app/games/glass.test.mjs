import assert from "node:assert/strict";
import test from "node:test";
import { clearWindow, colors, firstOpen, matchNumber, paintPane, shuffleColors, startDrawing, undoPaint, windowPalette } from "./glass.ts";
import { existsSync, readFileSync } from "node:fs";
import { URL } from "node:url";
import { glassCatalog, pictures } from "./glassScenes.ts";
import { dealPieces, fitPiece, puzzlePicture, windowFrame } from "./glassPuzzle.ts";

const extraPath = new URL("../../staging-assets/games/light.v1.json", import.meta.url);
const extra = existsSync(extraPath) ? JSON.parse(readFileSync(extraPath, "utf8")) : [];
const playable = glassCatalog(extra);

test("each scene has distinct named panes, an illustration palette and a parent reference", () => {
  assert.equal(pictures.length, 3);
  assert.equal(new Set(pictures.map(p => p.name)).size, pictures.length);
  for (const { panes, reference } of pictures) {
    assert.match(reference, /\d+:\d/);
    assert.equal(new Set(panes.map(p => p.name)).size, panes.length);
    assert(panes.every(p => p.path.startsWith("M") && colors[p.sample]));
  }
  assert.equal(colors.length, new Set(colors.map(c => c.motif)).size);
});

test("any color can go anywhere, including recoloring the same pane and erasing", () => {
  for (const { panes } of playable) {
    const start = clearWindow(panes.length);
    for (let i = 0; i < panes.length; i++) {
      let board = start;
      for (const color of colors.keys()) {
        board = paintPane(board, i, color);
        assert.equal(board.panes[i], color);
        assert.equal(paintPane(board, i, color), board);
        assert.equal(board.panes.filter(c => c !== null).length, 1);
      }
      board = paintPane(board, i, null);
      assert.equal(board.panes[i], null);
      for (let n = colors.length; n > 0; n--) {
        board = undoPaint(board);
        assert.equal(board.panes[i], n - 1);
      }
      assert.deepEqual(undoPaint(board), start);
      assert(start.panes.every(c => c === null));
    }
  }
});

test("replaying a window starts fresh while other pictures keep their work", () => {
  const first = paintPane(clearWindow(6), 4, 7);
  const second = paintPane(clearWindow(7), 1, 0);
  const fresh = clearWindow(first.panes.length, first);
  assert.equal(fresh.undo.length, 0);
  assert.equal(undoPaint(fresh), fresh);
  assert.notEqual(first.tone, fresh.tone);
  assert(colors.every(c => c[first.tone] !== c[fresh.tone]));
  assert.equal(first.panes[4], 7);
  assert.equal(second.panes[1], 0);
  assert.equal(paintPane(fresh, 100, 2), fresh);
  assert.equal(paintPane(fresh, 2, 100), fresh);
});

test("the picture chooser and parent readings start at Bethlehem and follow the Gospel stories", () => {
  assert.deepEqual(pictures.map(p => p.name), ["Bethlehem", "Calm Sea", "Lost Sheep"]);
});

test("a window numbers just the paints needed for its starting pieces, even after shuffling", () => {
  for (const original of playable) {
    assert.deepEqual(windowPalette(original, "free"), [...colors.keys()]);
    for (const picture of [original, shuffleColors(original, () => .8)]) {
      for (const mode of ["quick", "full", "series"]) {
        let drawing = startDrawing(picture, mode);
        const palette = windowPalette(picture, mode);
        const targets = picture.panes.filter((_, i) => drawing.panes[i] === null);
        assert.deepEqual(palette, [...new Set(targets.map(p => p.sample))].sort((a, b) => a - b));
        for (const sample of palette) {
          let i;
          while ((i = firstOpen(picture, drawing, sample)) >= 0) {
            const next = matchNumber(picture, drawing, i, sample);
            assert.notEqual(next, drawing);
            drawing = next;
          }
          assert.deepEqual(windowPalette(picture, mode), palette);
        }
        assert.deepEqual(drawing.panes, picture.panes.map(p => p.sample));
      }
    }
  }
});

test("every numbered window accepts just its matching color and finishes on the last piece", () => {
  for (const mode of ["quick", "full", "series"]) {
    for (const picture of playable) {
      const size = mode === "quick" ? 5 : picture.panes.length;
      const original = startDrawing(picture, mode);
      let board = original;
      assert.equal(board.panes.filter(p => p === null).length, size);
      for (let remaining = size; remaining; remaining--) {
        const i = firstOpen(picture, board);
        const { sample, label } = picture.panes[i];
        assert(label.every(Number.isFinite));
        assert.equal(firstOpen(picture, board, sample), i);
        assert.equal(matchNumber(picture, board, i, null), board);
        assert.equal(matchNumber(picture, board, i, (sample + 1) % colors.length), board);
        board = matchNumber(picture, board, i, sample);
        assert.equal(matchNumber(picture, board, i, sample), board);
        assert.equal(firstOpen(picture, board) < 0, remaining === 1);
      }
      assert.deepEqual(board.panes, picture.panes.map(p => p.sample));
      assert.deepEqual(startDrawing(picture, mode, board).panes, original.panes);
      assert(startDrawing(picture, "free").panes.every(p => p === null));
    }
  }
});

test("the default numbers give familiar colors to the main objects", () => {
  const expected = {
    star: { Star: "Gold", Door: "Brown", "Right house": "Cream" },
    boat: { Sun: "Gold", Boat: "Brown", "Large sail": "Cream", "Small sail": "Cream", "Rolling wave": "Blue" },
    sheep: { Fleece: "Cream", "Fluffy curls": "Cream", "Face and ears": "Brown", Meadow: "Green" },
  };
  for (const { detail, panes } of pictures) {
    for (const [name, color] of Object.entries(expected[detail])) {
      assert.equal(colors[panes.find(pane => pane.name === name).sample].name, color);
    }
  }
});

test("shuffle draws per pane, preserving the artwork, references and natural palette", () => {
  for (const original of pictures) {
    const before = globalThis.structuredClone(original);
    let calls = 0;
    const shuffled = shuffleColors(original, () => { calls++; return 0; });
    assert.equal(calls, original.panes.length);
    assert.notDeepEqual(shuffled, shuffleColors(original, () => .999));
    assert.equal(shuffled.reference, original.reference);
    shuffled.panes.forEach(({ sample, ...shape }, i) => {
      assert.deepEqual({ ...shape, sample: original.panes[i].sample }, original.panes[i]);
      assert.ok(colors[sample]);
    });
    assert.deepEqual(original, before);
  }
});

test("even repeated random draws separate neighboring panes and formerly identical colors", () => {
  const groups = {
    star: [["Left ray", "Right ray", "Star"], ["Left house", "Tall house", "Right house"], ["Door", "Tall house"]],
    boat: [["Large sail", "Small sail", "Boat"], ["Boat", "Rolling wave"], ["Rolling wave", "Near wave"]],
    sheep: [["Far hill", "High hill", "Meadow"], ["Left bank", "Meadow", "Right bank"], ["Fleece", "Fluffy curls", "Face and ears"]],
  };
  for (const original of pictures) {
    for (const draw of [0, .2, .5, .999]) {
      const { panes } = shuffleColors(original, () => draw);
      for (const group of groups[original.detail]) {
        const samples = group.map(name => panes.find(p => p.name === name).sample);
        assert.equal(new Set(samples).size, group.length, group.join(", "));
      }
    }
  }
});

test("shuffled five-piece, whole and series drawings use the same key for prefills, hints and completion", () => {
  for (const mode of ["quick", "full", "series"]) {
    for (const original of playable) {
      const picture = shuffleColors(original, () => .25);
      let drawing = startDrawing(picture, mode);
      assert.equal(drawing.panes.filter(p => p === null).length, mode === "quick" ? 5 : picture.panes.length);
      for (const [i, pane] of picture.panes.entries()) {
        if (drawing.panes[i] !== null) {
          assert.equal(drawing.panes[i], pane.sample);
          continue;
        }
        assert.equal(firstOpen(picture, drawing, pane.sample), i);
        assert.equal(matchNumber(picture, drawing, i, (pane.sample + 1) % colors.length), drawing);
        drawing = matchNumber(picture, drawing, i, pane.sample);
      }
      assert.equal(firstOpen(picture, drawing), -1);
      assert.deepEqual(drawing.panes, picture.panes.map(p => p.sample));
    }
  }
});

test("local Light panels keep their frame, labels, colors and quick targets in both games",
  { skip: !existsSync(extraPath) && "No local Light export" }, () => {
    assert.deepEqual(extra.map(p => [p.detail, p.panes.length]), [
      ["light-01", 20], ["light-02", 12], ["light-03", 16],
      ["light-05", 15], ["light-18", 19], ["light-23", 17],
    ]);
    assert.deepEqual(glassCatalog(extra).map(p => p.detail), [
      "light-01", "light-02", "light-03", "light-05", "star", "boat", "light-18", "sheep", "light-23",
    ]);
    assert.deepEqual(glassCatalog(), pictures);
    for (const picture of extra) {
      const puzzle = puzzlePicture(picture);
      assert.equal(windowFrame(picture), "M0 20H360V380H0Z");
      assert.equal(new Set(picture.panes.map(p => p.name)).size, picture.panes.length);
      assert.deepEqual(Object.keys(picture.panel).sort(), ["after", "inlays"]);
      assert.ok(picture.name.trim() && picture.reference.trim());
      let game = dealPieces(puzzle);
      for (const [i, pane] of picture.panes.entries()) {
        assert.equal(puzzle.panes[i].path, pane.path);
        assert(pane.name.trim() && colors[pane.sample]);
        const [x, y] = pane.label;
        assert(x >= 14 && x <= 346 && y >= 34 && y <= 366);
        for (const { label: [a, b] } of picture.panes.slice(0, i)) {
          assert(Math.hypot(x - a, y - b) >= 28, pane.name);
        }
        const piece = game.tray.find(p => p !== null);
        game = fitPiece(game, piece, true);
      }
      assert.equal(new Set(game.placed).size, picture.panes.length);
      for (const draw of [0, .5, .9999]) {
        const mixed = shuffleColors(picture, () => draw);
        const index = new Map(mixed.panes.map(p => [p.name, p.sample]));
        for (const pane of mixed.panes) for (const other of pane.neighbors) {
          assert(index.has(other));
          assert.notEqual(index.get(other), pane.sample);
        }
        assert.equal(startDrawing(mixed, "quick").panes.filter(c => c === null).length, 5);
      }
    }
  });
