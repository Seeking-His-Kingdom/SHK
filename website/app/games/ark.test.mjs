import assert from "node:assert/strict";
import test from "node:test";
import { animals, chooseAnimal, deal, showPair } from "./arkRound.ts";
import { forAge } from "./children.ts";

test("each deal has three visible pairs and a replay always changes their positions", () => {
  for (const n of [0, 0.1, 0.49, 0.7, 0.999]) {
    const first = deal(undefined, () => n);
    const second = deal(first, () => n);
    assert.notDeepEqual(first.cards, second.cards);
    for (const round of [first, second]) {
      assert.deepEqual(round.cards.toSorted(), [...animals, ...animals].sort());
      assert.deepEqual(round.aboard, []);
      assert.equal(round.selected, undefined);
    }
  }
});

test("double taps cancel, mistakes allow an immediate retry and hints never award a match", () => {
  const round = deal();
  const a = round.cards[0];
  const b = round.cards.findIndex(other => other !== a);
  assert.deepEqual(chooseAnimal(chooseAnimal(round, 0), 0), round);
  const missed = chooseAnimal(chooseAnimal(round, b), 0);
  assert.deepEqual(missed.mismatch, [b, 0]);
  assert.equal(showPair(missed).hint, a);
  const retry = chooseAnimal(missed, b);
  assert.equal(retry.mismatch, undefined);
  const helped = showPair(retry);
  assert.equal(helped.hint, round.cards[b]);
  assert.deepEqual(helped.aboard, []);
  assert.equal(chooseAnimal(helped, round.cards.lastIndexOf(round.cards[b])).aboard.length, 1);
});

test("a hint keeps pointing at the second animal until the pair boards or the choice changes", () => {
  const round = showPair(deal());
  const picked = chooseAnimal(round, 0);
  assert.equal(picked.hint, round.cards[0]);
  assert.equal(chooseAnimal(picked, round.cards.lastIndexOf(round.hint)).hint, undefined);
  assert.equal(chooseAnimal(picked, 0).hint, undefined);
  assert.equal(chooseAnimal(round, round.cards.findIndex(a => a !== round.hint)).hint, undefined);
});

test("matched pairs stay fixed and cannot score again, even after the last match", () => {
  const initial = deal();
  let round = initial;
  for (const animal of animals) {
    const one = round.cards.indexOf(animal);
    const two = round.cards.lastIndexOf(animal);
    round = chooseAnimal(chooseAnimal(round, one), two);
    assert.equal(round.cards, initial.cards);
    assert.equal(chooseAnimal(round, one), round);
    assert.ok(!round.aboard.includes(showPair(round).hint));
  }
  assert.deepEqual(round.aboard, animals);
  assert.equal(showPair(round), round);
  assert.equal(chooseAnimal(round, -1), round);
});

test("the optional age filter is inclusive, supports overlap and can show all after no matches", () => {
  const titles = [{ ages: [3, 6] }, { ages: [6, 9] }];
  assert.deepEqual(forAge(titles, 3), [titles[0]]);
  assert.deepEqual(forAge(titles, 6), titles);
  assert.deepEqual(forAge(titles, 9), [titles[1]]);
  assert.deepEqual(forAge(titles, 10), []);
  assert.deepEqual(forAge(titles, null), titles);
});
