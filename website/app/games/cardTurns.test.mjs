import assert from "node:assert/strict";
import test from "node:test";
import { activeSide, canFinish, handSizes, playCard, shownPrompt, sketchSeconds, startCardTurns, turnSeconds } from "./cardTurns.ts";
import { categories, createSubjectPools } from "./gameSubjects.ts";

const prompts = createSubjectPools()("passphrase", categories).map(subject => subject.name);

test("the available hand sizes and existing Passphrase subjects work together", () => {
  assert.deepEqual(handSizes, [1, 3, 5, 10]);
  for (const n of [0, 2, 3.5, 11]) assert.throws(() => startCardTurns(prompts, n, false), RangeError);
  assert.throws(() => startCardTurns([], 3, true), RangeError);
  for (const category of categories) {
    const selection = createSubjectPools()("passphrase", [category]).map(subject => subject.name);
    const game = startCardTurns(selection, 10, true);
    assert.deepEqual(new Set(game.deck), new Set(selection));
  }
});

test("a covered subject cannot be seen, scored, passed or silently replaced", () => {
  const ready = startCardTurns(prompts, 3, false);
  assert.equal(shownPrompt(ready), undefined);
  for (const action of ["cover", "correct", "pass", "finish", "next"]) assert.equal(playCard(ready, action), ready);
  const showing = playCard(playCard(ready, "show"), "pass");
  const covered = playCard(showing, "cover");
  assert.equal(covered.played, 1);
  assert.equal(shownPrompt(covered), undefined);
  assert.deepEqual(playCard(covered, "show"), showing);
  assert.equal(playCard(showing, "next"), showing);
  assert.equal(playCard(showing, "finish"), showing);
});

test("Everyone shares a score and hands off only after the selected number of cards", () => {
  for (const size of handSizes) {
    let game = startCardTurns(prompts, size, false);
    const seen = new Set();
    let score = 0;
    for (let turn = 1; turn <= 4; turn++) {
      assert.equal(game.turn, turn);
      assert.equal(game.played, 0);
      assert.equal(game.correct, 0);
      assert.equal(shownPrompt(game), undefined);
      game = playCard(game, "show");
      for (let i = 0; i < size; i++) {
        assert.equal(game.stage, "showing");
        assert.equal(game.played, i);
        seen.add(shownPrompt(game));
        game = playCard(game, i % 2 ? "pass" : "correct");
        if (!(i % 2)) score++;
        assert.deepEqual(game.scores, { A: score, B: 0 });
      }
      assert.equal(seen.size, turn * size);
      assert.equal(game.stage, "between");
      assert.equal(game.correct, Math.ceil(size / 2));
      assert.equal(shownPrompt(game), undefined);
      assert.equal(playCard(game, "correct"), game);
      assert(canFinish(game));
      game = playCard(game, turn < 4 ? "next" : "finish");
    }
    assert.equal(game.stage, "finished");
    for (const action of ["show", "cover", "correct", "pass", "finish", "next"]) assert.equal(playCard(game, action), game);
  }
});

test("Two teams alternate full hands and can finish only after equal turns", () => {
  let game = startCardTurns(prompts, 3, true);
  for (const [side, points, a, b] of [["A", 3, 3, 0], ["B", 1, 3, 1], ["A", 0, 3, 1], ["B", 2, 3, 3]]) {
    assert.equal(activeSide(game), side);
    assert.equal(shownPrompt(game), undefined);
    game = playCard(game, "show");
    for (let i = 0; i < 3; i++) game = playCard(game, i < points ? "correct" : "pass");
    assert.equal(game.stage, "between");
    assert.equal(game.correct, points);
    assert.deepEqual(game.scores, { A: a, B: b });
    assert.equal(canFinish(game), side === "B");
    if (side === "A") assert.equal(playCard(game, "finish"), game);
    game = playCard(game, game.turn === 4 ? "finish" : "next");
  }
  assert.equal(game.stage, "finished");
  assert.deepEqual(game.scores, { A: 3, B: 3 });
  const replay = startCardTurns(prompts, 3, true);
  assert.deepEqual(replay.scores, { A: 0, B: 0 });
  assert.equal(replay.stage, "ready");
});

test("a tiny category cycles only after all its cards are used", () => {
  const pair = prompts.slice(0, 2);
  let game = playCard(startCardTurns(pair, 10, false), "show");
  let previous;
  for (let i = 0; i < 10; i++) {
    const subject = shownPrompt(game);
    assert(pair.includes(subject));
    assert.notEqual(subject, previous);
    previous = subject;
    game = playCard(game, "pass");
  }
  assert.equal(game.stage, "between");
  assert.equal(game.scores.A, 0);
});

test("Classic lets the actor score a hidden subject without exposing the next one", () => {
  for (const cards of handSizes) {
    let game = startCardTurns(prompts, cards, false, "private");
    for (let i = 0; i < cards; i++) {
      assert.equal(game.stage, "ready");
      assert.equal(shownPrompt(game), undefined);
      assert.equal(playCard(game, "correct"), game);
      assert.equal(playCard(game, "pass"), game);
      const shown = playCard(game, "show");
      assert.equal(shownPrompt(shown), game.deck[i]);
      const hidden = playCard(shown, "cover");
      assert.equal(hidden.stage, "hidden");
      assert.equal(shownPrompt(hidden), undefined);
      assert.deepEqual(playCard(hidden, "show"), shown);
      assert.equal(playCard(hidden, "next"), hidden);
      assert.equal(playCard(hidden, "finish"), hidden);
      game = playCard(hidden, i % 2 ? "pass" : "correct");
      assert.equal(game.played, i + 1);
      assert.equal(game.correct, Math.ceil((i + 1) / 2));
      assert.equal(shownPrompt(game), undefined);
    }
    assert(canFinish(game));
    assert.deepEqual(game.scores, { A: Math.ceil(cards / 2), B: 0 });
    const next = playCard(game, "next");
    assert.equal(shownPrompt(next), undefined);
    assert.equal(shownPrompt(playCard(next, "show")), game.deck[cards]);
  }
});

test("private and outward cards give teams the same points and equal numbers of turns", () => {
  for (const view of ["private", "outward"]) {
    let game = startCardTurns(prompts, 3, true, view);
    for (let turn = 1; turn <= 4; turn++) {
      assert.equal(game.turn, turn);
      assert.equal(game.stage, "ready");
      assert.equal(shownPrompt(game), undefined);
      for (let i = 0; i < 3; i++) {
        game = playCard(game, "show");
        assert.equal(shownPrompt(game), game.deck[(turn - 1) * 3 + i]);
        if (view === "private" && i === 1) game = playCard(game, "cover");
        game = playCard(game, i === 0 || turn % 2 ? "correct" : "pass");
        if (i < 2) assert.equal(game.stage, view === "private" ? "ready" : "showing");
      }
      assert.equal(game.stage, "between");
      assert.equal(canFinish(game), turn % 2 === 0);
      if (turn % 2) assert.equal(playCard(game, "finish"), game);
      game = playCard(game, turn < 4 ? "next" : "finish");
    }
    assert.deepEqual(game.scores, { A: 6, B: 2 });
    assert.equal(game.stage, "finished");
    assert.equal(shownPrompt(game), undefined);
  }
});

test("only the four timed turn lengths are offered and waiting does not spend time", () => {
  assert.deepEqual(turnSeconds, [30, 60, 90, 120]);
  for (const seconds of [0, 15, 45, 60.5, 121]) {
    assert.throws(() => startCardTurns(prompts, { seconds }, false), RangeError);
  }
  for (const seconds of turnSeconds) {
    const ready = startCardTurns(prompts, { seconds }, false);
    assert.equal(ready.clock.deadline, null);
    assert.equal(playCard(ready, "tick", 80000), ready);
    const started = playCard(ready, "show", 100000);
    const deadline = 100000 + seconds * 1000;
    assert.equal(started.clock.deadline, deadline);
    assert.equal(playCard(started, "tick", 100999), started);
    assert.equal(playCard(started, "tick", deadline - 1).clock.seconds, 1);
    assert.equal(playCard(started, "tick", deadline).stage, "between");
  }
  const cards = playCard(startCardTurns(prompts, 1, false), "show", 0);
  assert.equal(playCard(cards, "tick", 1000000), cards);
  assert.equal(playCard(cards, "correct", 1000000).stage, "between");
});

test("a timed guesser can play past ten cards and covering never restarts the clock", () => {
  let game = playCard(startCardTurns(prompts, { seconds: 30 }, false), "show", 0);
  for (let i = 0; i < 12; i++) {
    assert.equal(shownPrompt(game), game.deck[i]);
    game = playCard(game, i % 3 ? "correct" : "pass", 1000 + i * 1000);
  }
  const current = shownPrompt(game);
  game = playCard(game, "cover", 14000);
  assert.equal(shownPrompt(game), undefined);
  assert.equal(playCard(game, "correct", 14000), game);
  game = playCard(game, "show", 22000);
  assert.equal(shownPrompt(game), current);
  assert.equal(game.clock.seconds, 8);
  assert.equal(game.clock.deadline, 30000);
  game = playCard(game, "cover", 29000);
  game = playCard(game, "show", 30000);
  assert.equal(game.stage, "between");
  assert.equal(shownPrompt(game), undefined);
  assert.equal(game.played, 12);
  assert.equal(game.correct, 8);
  assert(canFinish(game));
  const ready = playCard(game, "next", 90000);
  assert.equal(ready.clock.seconds, 30);
  assert.equal(ready.clock.deadline, null);
  assert.equal(shownPrompt(playCard(ready, "show", 95000)), game.deck[13]);
  assert.equal(playCard(game, "finish", 91000).stage, "finished");
});

test("Classic keeps a new subject private and available when time runs out before it is seen", () => {
  let game = playCard(startCardTurns(prompts, { seconds: 60 }, false, "private"), "show", 1000);
  game = playCard(game, "cover", 3000);
  assert.equal(shownPrompt(game), undefined);
  game = playCard(game, "correct", 18000);
  assert.equal(game.stage, "ready");
  assert.equal(game.clock.deadline, 61000);
  assert.equal(shownPrompt(game), undefined);
  game = playCard(game, "show", 20000);
  assert.equal(shownPrompt(game), game.deck[1]);
  assert.equal(game.clock.seconds, 41);
  game = playCard(game, "pass", 60999);
  game = playCard(game, "tick", 95000);
  assert.equal(game.stage, "between");
  assert.equal(game.correct, 1);
  assert.equal(game.played, 2);
  const next = playCard(playCard(game, "next", 100000), "show", 200000);
  assert.equal(shownPrompt(next), game.deck[2]);
  assert.equal(next.clock.deadline, 260000);
});

test("late controls cannot score, pass, reveal or advance the handoff, even after a delayed tick", () => {
  for (const view of ["outward", "private"]) {
    const game = playCard(startCardTurns(prompts, { seconds: 30 }, true, view), "show", 1000);
    for (const live of [game, playCard(game, "cover", 18000)]) {
      for (const action of ["correct", "pass", "show", "cover", "next", "finish", "tick"]) {
        for (const now of [31000, 90000]) {
          const expired = playCard(live, action, now);
          assert.equal(expired.stage, "between");
          assert.deepEqual(expired.scores, { A: 0, B: 0 });
          assert.equal(expired.clock.seconds, 0);
          assert.equal(expired.clock.deadline, null);
          assert.equal(expired.played, 0);
          assert.equal(shownPrompt(expired), undefined);
          assert.equal(playCard(expired, "tick", 95000), expired);
          const next = playCard(playCard(expired, "next", 97000), "show", 99000);
          assert.equal(shownPrompt(next), game.deck[1]);
        }
      }
    }
  }
});

test("both timed directions give equal team turns with different numbers of guesses", () => {
  for (const view of ["private", "outward"]) {
    let game = startCardTurns(prompts, { seconds: 30 }, true, view);
    for (let turn = 1; turn <= 4; turn++) {
      const start = turn * 60000;
      assert.equal(activeSide(game), turn % 2 ? "A" : "B");
      assert.equal(game.clock.deadline, null);
      for (let i = 0; i < turn; i++) {
        game = playCard(game, "show", start + i * 2000);
        game = playCard(game, "correct", start + i * 2000 + 1000);
      }
      assert.equal(game.clock.deadline, start + 30000);
      game = playCard(game, "tick", start + 30000);
      assert.equal(game.correct, turn);
      assert.equal(canFinish(game), turn % 2 === 0);
      if (turn % 2) assert.equal(playCard(game, "finish", start + 31000), game);
      game = playCard(game, turn < 4 ? "next" : "finish", start + 35000);
    }
    assert.equal(game.stage, "finished");
    assert.deepEqual(game.scores, { A: 4, B: 6 });
  }
});

test("the drawing timer keeps the chosen hand size and only offers 90, 60 or 30 seconds per sketch", () => {
  assert.deepEqual(sketchSeconds, [90, 60, 30]);
  for (const seconds of [0, -30, 15, 45, 120]) {
    assert.throws(() => startCardTurns(prompts, { cards: 3, seconds }, false), RangeError);
  }
  assert.throws(() => startCardTurns(prompts, { cards: 2, seconds: 60 }, false), RangeError);
  for (const cards of handSizes) {
    for (const seconds of sketchSeconds) {
      const game = startCardTurns(prompts, { cards, seconds }, false);
      assert.equal(game.clock.scope, "sketch");
      assert.equal(game.cardsPerTurn, cards);
      assert.equal(game.clock.deadline, null);
      assert.equal(playCard(game, "tick", 200000), game);
      assert.equal(playCard(game, "show", 200000).clock.deadline, 200000 + seconds * 1000);
    }
  }
});

test("both drawing directions wait between sketches and only start the next timer on reveal", () => {
  for (const view of ["private", "outward"]) {
    let game = startCardTurns(prompts, { cards: 3, seconds: 90 }, false, view);
    for (let i = 0; i < 3; i++) {
      const now = i * 300000;
      assert.equal(game.stage, "ready");
      assert.equal(game.clock.deadline, null);
      assert.equal(shownPrompt(game), undefined);
      assert.equal(playCard(game, "correct", now), game);
      game = playCard(game, "show", now);
      assert.equal(shownPrompt(game), game.deck[i]);
      assert.equal(game.clock.seconds, 90);
      game = playCard(game, "cover", now + 5000);
      assert.equal(shownPrompt(game), undefined);
      if (view === "outward" || i === 0) {
        game = playCard(game, "show", now + 25000);
        assert.equal(game.clock.seconds, 65);
        assert.equal(shownPrompt(game), game.deck[i]);
      }
      assert.equal(game.clock.deadline, now + 90000);
      game = playCard(game, i === 0 ? "pass" : "correct", now + 89999);
      assert.equal(playCard(game, "tick", now + 200000), game);
    }
    assert(canFinish(game));
    assert.deepEqual(game.scores, { A: 2, B: 0 });
    assert.equal(game.played, 3);
    assert.equal(game.timedOut, 0);
    assert.equal(game.clock.seconds, 90);
  }
});

test("a late tap or delayed tick retires only one sketch and leaves the next card covered", () => {
  for (const view of ["private", "outward"]) {
    const shown = playCard(startCardTurns(prompts, { cards: 3, seconds: 30 }, false, view), "show", 1000);
    for (const live of [shown, playCard(shown, "cover", 5000)]) {
      for (const action of ["show", "cover", "correct", "pass", "tick"]) {
        const expired = playCard(live, action, action === "tick" ? 500000 : 31000);
        assert.equal(expired.played, 1);
        assert.equal(expired.timedOut, 1);
        assert.equal(expired.clock.seconds, 0);
        assert.equal(expired.clock.deadline, null);
        assert.equal(expired.scores.A, 0);
        assert.equal(expired.stage, "ready");
        assert.equal(shownPrompt(expired), undefined);
        assert.equal(playCard(expired, "tick", 600000), expired);
        const second = playCard(expired, "show", 700000);
        assert.equal(shownPrompt(second), shown.deck[1]);
        assert.equal(second.clock.deadline, 730000);
        assert.equal(second.clock.seconds, 30);
      }
    }
  }
});

test("finishing sketches by timeout, score and pass still gives teams equal hands", () => {
  for (const view of ["outward", "private"]) {
    let game = startCardTurns(prompts, { cards: 3, seconds: 60 }, true, view);
    for (const team of ["A", "B"]) {
      assert.equal(activeSide(game), team);
      assert.equal(game.timedOut, 0);
      assert.equal(game.clock.deadline, null);
      for (const action of ["correct", "pass", "tick"]) {
        const now = game.index * 100000;
        game = playCard(game, "show", now);
        game = playCard(game, action, now + (action === "tick" ? 60000 : 10000));
      }
      assert.equal(game.stage, "between");
      assert.equal(game.played, 3);
      assert.equal(game.timedOut, 1);
      assert.equal(game.correct, 1);
      assert.equal(canFinish(game), team === "B");
      game = playCard(game, team === "A" ? "next" : "finish", game.index * 100000);
    }
    assert.equal(game.stage, "finished");
    assert.deepEqual(game.scores, { A: 1, B: 1 });
    assert.equal(game.index, 6);
  }
});
