import assert from "node:assert/strict";
import test from "node:test";
import { animalSets } from "./animalSets.ts";
import { advance, guess, modes, questionsPerGame, startQuiz } from "./guessAnimalRound.ts";

const all = animalSets.flatMap(set => Object.values(set));

test("each mode covers every animal across three plays with three distinct choices", () => {
  for (const mode of modes) for (const random of [() => 0, () => .9999, Math.random]) {
    let quiz;
    const seen = new Set();
    for (let game = 0; game < 3; game++) {
      quiz = startQuiz(mode, quiz, random);
      for (let n = 1; n <= questionsPerGame; n++) {
        assert.equal(quiz.mode, mode);
        assert.equal(quiz.number, n);
        assert.equal(quiz.choices.length, 3);
        assert.equal(new Set(quiz.choices).size, 3);
        assert.ok(quiz.choices.every(a => all.includes(a)));
        assert.ok(quiz.choices.includes(quiz.animal));
        assert.ok(quiz.choices.filter(a => a.endsWith(" fish")).length <= 1);
        assert.equal(quiz.hint, undefined);
        assert.equal(quiz.missed, undefined);
        seen.add(quiz.animal);
        const correct = guess(quiz, quiz.animal);
        quiz = advance(correct, random);
        if (n === questionsPerGame) assert.equal(quiz, correct);
      }
    }
    assert.deepEqual(seen, new Set(all));
    const replay = startQuiz(mode, quiz, random);
    assert.equal(replay.number, 1);
    assert.notEqual(replay.animal, quiz.animal);
  }
});

test("a retry or hint keeps the same pictures, and a correct answer locks the question", () => {
  for (const mode of modes) {
    const quiz = startQuiz(mode);
    const other = quiz.choices.find(a => a !== quiz.animal);
    assert.equal(guess(quiz, "unknown"), quiz);
    let retry = { ...quiz, hint: true };
    for (let i = 0; i < 8; i++) {
      retry = guess(retry, other);
      assert.equal(retry.missed, other);
      assert.equal(retry.choices, quiz.choices);
      assert.equal(retry.hint, true);
      assert.equal(advance(retry), retry);
    }
    const correct = guess(retry, quiz.animal);
    assert.equal(correct.correct, true);
    assert.equal(correct.missed, undefined);
    assert.equal(correct.hint, false);
    assert.equal(guess(correct, other), correct);
    assert.equal(guess(correct, quiz.animal), correct);
    assert.equal(advance(correct).number, 2);
  }
});
