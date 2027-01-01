import { test } from "node:test";
import assert from "node:assert/strict";
import { boards, lineBetween, makePuzzle, matchLine, verseParts, versePool, versePuzzle } from "./wordGrid.ts";
import { createSubjectPools } from "./gameSubjects.ts";
import catalog from "../../staging-assets/games/game-subjects.v1.json" with { type: "json" };
import passages from "./searchVerses.json" with { type: "json" };
import { wordPool } from "./hangman.ts";

test("puzzle paths stay inside the board, spell all targets, and accept either selection direction", () => {
  const subjects = createSubjectPools(catalog);
  for (const topic of ["People", "Places", "Things", "Ideas", "Bible books"]) {
    const pool = wordPool(subjects("hangman", [topic]));
    for (const board of boards) for (let i = 0; i < 15; i++) {
      const puzzle = makePuzzle(pool, board);
      assert.ok(puzzle, topic);
      const { letters, words, size } = puzzle;
      assert.match(letters.join(""), /^[A-Z]+$/);
      assert.equal(letters.length, size ** 2);
      assert.equal(new Set(words.map(p => p.word)).size, board.count);
      for (const { word, cells } of words) {
        const a = cells[0], b = cells.at(-1);
        assert.ok(cells.every(n => n >= 0 && n < letters.length));
        assert.equal(cells.map(n => letters[n]).join(""), word);
        assert.equal(matchLine(puzzle, a, b), word);
        assert.equal(matchLine(puzzle, b, a), word);
        const dx = (b % size - a % size) / (word.length - 1);
        const dy = (Math.floor(b / size) - Math.floor(a / size)) / (word.length - 1);
        assert.ok(board.directions.some(([x, y]) => x === dx && y === dy));
      }
    }
  }
});

test("slanted paths cannot wrap rows and accidental duplicate words still work", () => {
  assert.deepEqual(lineBetween(7, 8, 8), []);
  assert.deepEqual(lineBetween(7, 28, 8), [7, 14, 21, 28]);
  assert.equal(makePuzzle(["Acts", "1 John", "red sea", "Bed", "Acts"], boards[0]), null);
  const puzzle = { size: 4, letters: [..."AMOSAMOSTESTTEST"], words: [{ word: "AMOS", cells: [0, 1, 2, 3] }] };
  assert.equal(matchLine(puzzle, 7, 4), "AMOS");
  assert.equal(matchLine(puzzle, 0, 4), undefined);
});

test("Key Verses keeps original words and punctuation without targeting fragments", () => {
  const line = "Heaven, heaven! king’s strong-hold; LORD: 3rd.";
  assert.equal(verseParts(line).join(""), line);
  assert.deepEqual(versePool(line), ["heaven", "lord"]);
  assert.equal(versePuzzle([{ reference: "sample", text: line }], boards[0]), null);
});

test("Key Verses puzzles use one complete passage per board and avoid immediate repeats", () => {
  assert.equal(new Set(passages.map(p => p.reference)).size, passages.length);
  for (const passage of passages) {
    assert.equal(verseParts(passage.text).join(""), passage.text);
    assert.doesNotMatch(passage.text, /¶/);
  }
  for (const board of boards) {
    let previous;
    for (let turn = 0; turn < 30; turn++) {
      const puzzle = versePuzzle(passages, board, previous);
      assert.ok(puzzle);
      assert.notEqual(puzzle.passage.reference, previous);
      previous = puzzle.passage.reference;
      const parts = verseParts(puzzle.passage.text).map(word => word.toUpperCase());
      assert.equal(new Set(puzzle.words.map(p => p.word)).size, board.count);
      for (const { word, cells } of puzzle.words) {
        assert.ok(parts.includes(word));
        assert.equal(matchLine(puzzle, cells[0], cells.at(-1)), word);
      }
    }
  }
});
