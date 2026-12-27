import assert from "node:assert/strict";
import test from "node:test";
import { sections } from "./bookOrder.ts";
import { findChoices, localDay } from "./triviaRound.ts";
import {
  makeRoster, compare, dailyRound, eras, frequencyBand, randomRound, outcome, submitGuess, guessLimit,
} from "./scriptleRound.ts";

const people = makeRoster(sections);
const person = label => people.find(p => p.label === label);

test("Scriptle has 13 distinct pilot profiles and section and role pairs remain unique", () => {
  assert.equal(people.length, 13);
  assert.equal(new Set(people.map(p => p.id)).size, people.length);
  assert.equal(new Set(people.map(p => p.label)).size, people.length);
  for (const p of people) {
    assert.match(p.story, / \d+:\d+/);
    assert.ok(p.role);
    assert.ok(eras.includes(p.era));
    assert.ok(p.letters > 0);
    for (const guess of people) {
      const clues = compare(guess, p);
      assert.equal(clues.section === "match" && clues.role === "match", guess.id === p.id);
      assert.equal(clues.section === "partial", guess.section !== p.section && guess.testament === p.testament);
      assert.equal(clues.section === "different", guess.testament !== p.testament);
      assert.equal(clues.role === "match", guess.role === p.role);
      assert.equal(clues.gender, p.gender === guess.gender ? "match" : "different");
      const group = verseCount => [6, 21, 51, 151].filter(min => verseCount >= min).length;
      const diff = group(p.verses) - group(guess.verses);
      assert.equal(clues.frequency, diff === 0 ? "match" : diff > 0 ? "higher" : "lower");
      assert.equal(clues.era === "match", guess.era === p.era);
      assert.equal(clues.era === "later", eras.indexOf(p.era) > eras.indexOf(guess.era));
      assert.equal(clues.era === "earlier", eras.indexOf(p.era) < eras.indexOf(guess.era));
      assert.equal(clues.length === "match", guess.letters === p.letters);
      assert.equal(clues.length === "more", p.letters > guess.letters);
      assert.equal(clues.length === "fewer", p.letters < guess.letters);
    }
  }
});

test("the story sets the section independently of the source for a role", () => {
  assert.deepEqual(compare(person("Paul"), person("Peter")), { section: "partial", role: "match", era: "earlier", length: "more", frequency: "match", gender: "match" });
  assert.deepEqual(compare(person("Moses"), person("John the Baptist")), { section: "different", role: "match", era: "later", length: "more", frequency: "lower", gender: "match" });
  assert.deepEqual(compare(person("Moses"), person("Miriam")), { section: "match", role: "different", era: "match", length: "more", frequency: "lower", gender: "different" });
  assert.equal(person("Jonah").section, "Minor Prophets");
  assert.equal(person("Jonah").roleRef, "2 Kings 14:25");
  assert.equal(person("David").role, "King");
  assert.equal(person("Daniel").section, "Major Prophets");
  assert.equal(person("Daniel").testament, "Old");
  assert.equal(person("Mary Magdalene").testament, "New");
});

test("frequency ranges include both endpoints and reject missing counts", () => {
  for (const [lo, hi, label, range] of [
    [1, 5, "Very rare", "1–5"], [6, 20, "Rare", "6–20"],
    [21, 50, "Occasional", "21–50"], [51, 150, "Frequent", "51–150"],
    [151, 954, "Very frequent", "151+"],
  ]) {
    for (const n of [lo, hi]) assert.deepEqual(frequencyBand(n), { label, min: lo, range });
  }
  for (const n of [0, -1, 1.5, NaN]) assert.throws(() => frequencyBand(n));
});

test("different verse totals within a group match, even across genders", () => {
  const jonah = person("Jonah"), esther = person("Esther");
  assert.equal(jonah.verses, 24);
  assert.equal(esther.verses, 45);
  assert.equal(compare(jonah, esther).frequency, "match");
  assert.equal(compare(jonah, esther).gender, "different");
  assert.equal(compare(person("Lydia"), esther).frequency, "higher");
  assert.equal(compare(esther, person("Lydia")).frequency, "lower");
  assert.equal(people.filter(p => p.gender === "Woman").length, 4);
  assert.equal(new Set(people.map(p => p.frequency.label)).size, 5);
});

test("letters count the display name without spaces, aliases or clarifications", () => {
  assert.equal(person("Joseph (son of Jacob and Rachel)").letters, 6);
  assert.equal(person("John the Baptist").letters, 14);
  assert.equal(person("Mary Magdalene").letters, 13);
  assert.equal(person("Paul").letters, 4);
  assert.equal(compare(person("David"), person("Jonah")).length, "match");
  assert.equal(compare(person("Peter"), person("Paul")).length, "fewer");
});

test("earlier and later follow story periods rather than book order", () => {
  assert.equal(compare(person("Noah"), person("Joseph (son of Jacob and Rachel)")).era, "later");
  assert.equal(compare(person("Esther"), person("Jonah")).era, "earlier");
  assert.equal(compare(person("Daniel"), person("Esther")).era, "match");
  assert.equal(compare(person("Peter"), person("Paul")).era, "later");
});

test("an alias resolves to the same person and cannot spend another guess", () => {
  for (const p of people) {
    for (const name of [p.label, ...(p.aliases ?? [])]) {
      const choices = findChoices(people, name.replace(/[^a-z0-9]+/gi, " "));
      assert.ok(choices.some(c => c.id === p.id), name);
    }
  }
  const round = submitGuess({ answer: person("David"), guesses: [] }, person("Peter"));
  assert.equal(submitGuess(round, findChoices(people, "Cephas")[0]), round);
  assert.equal(round.guesses.length, 1);
});

test("daily is replayable and rotates all names, random replay skips the previous person", () => {
  const day = localDay(new Date(2026, 11, 26));
  assert.deepEqual(dailyRound(people, day), dailyRound(people, localDay(new Date(2026, 11, 26, 23))));
  const days = people.map((_, i) => dailyRound(people, day + i).answer);
  assert.equal(new Set(days).size, people.length);
  for (const p of people) {
    for (let i = 0; i < people.length; i++) {
      const next = randomRound(people, p, () => i / people.length);
      assert.ok(next.answer && next.answer !== p);
      assert.deepEqual(next.guesses, []);
    }
  }
});

test("a sixth guess can still win, six misses end the round, and both outcomes lock it", () => {
  assert.equal(guessLimit, 6);
  for (const answer of people) {
    const others = people.filter(p => p !== answer);
    const round = others.slice(0, 5).reduce(submitGuess, { answer, guesses: [] });
    assert.equal(outcome(round), "playing");
    const win = submitGuess(round, answer);
    const loss = submitGuess(round, others[5]);
    assert.equal(outcome(win), "won");
    assert.equal(outcome(loss), "lost");
    assert.equal(submitGuess(loss, answer), loss);
    assert.equal(submitGuess(win, others[5]), win);
  }
});
