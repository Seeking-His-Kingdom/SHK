import assert from "node:assert/strict";
import test from "node:test";
import { animals, chooseAnimal, deal, showPair } from "./arkRound.ts";
import { forReading } from "./children.ts";

test("each deal has three visible pairs and a replay always changes their positions", () => {
  for (const n of [0, 0.1, 0.49, 0.7, 0.999]) {
    const first = deal(undefined, () => n);
    const second = deal(first, () => n);
    assert.notDeepEqual(first.cards, second.cards);
    for (const round of [first, second]) {
      const pairs = [...new Set(round.cards)];
      assert.equal(pairs.length, 3);
      assert.deepEqual(round.cards.toSorted(), [...pairs, ...pairs].sort());
      assert.deepEqual(round.aboard, []);
      assert.equal(round.selected, undefined);
    }
  }
});

test("all seven land animals board, with one returning pair from each earlier trip", () => {
  for (const random of [() => 0, () => .9999, Math.random]) {
    const first = deal(undefined, random);
    const second = deal(first, random);
    const third = deal(second, random, first);
    assert.equal(new Set([...first.cards, ...second.cards]).size, 6);
    assert.deepEqual(new Set([...first.cards, ...second.cards, ...third.cards]), new Set(animals));
    assert.ok(animals.includes("Brachiosaurus"));
    assert.equal(new Set(third.cards).size, 3);
    for (const group of [first, second]) assert.ok(third.cards.some(a => group.cards.includes(a)));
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
  const trio = [...new Set(round.cards)];
  for (const animal of trio) {
    const one = round.cards.indexOf(animal);
    const two = round.cards.lastIndexOf(animal);
    round = chooseAnimal(chooseAnimal(round, one), two);
    assert.equal(round.cards, initial.cards);
    assert.equal(chooseAnimal(round, one), round);
    assert.ok(!round.aboard.includes(showPair(round).hint));
  }
  assert.deepEqual(round.aboard, trio);
  assert.equal(showPair(round), round);
  assert.equal(chooseAnimal(round, -1), round);
});

test("reading filters keep collection order and do not use the suggested ages", () => {
  const titles = [
    { ages: [3, 10], reading: "picture" },
    { ages: [7, 12], reading: "book" },
    { ages: [3, 6], reading: "picture" },
  ];
  assert.deepEqual(forReading(titles, "picture"), [titles[0], titles[2]]);
  assert.deepEqual(forReading(titles, "book"), [titles[1]]);
  assert.deepEqual(forReading([titles[0]], "book"), []);
  assert.deepEqual(forReading(titles, "all"), titles);
});
