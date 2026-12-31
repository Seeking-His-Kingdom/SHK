import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { URL } from "node:url";
import { parseCitation } from "../shared/scripture/citation.ts";
import { sections } from "./bookOrder.ts";
import { findChoices, localDay } from "./triviaRound.ts";
import {
  makeRoster, compare, compareNames, initial, resolveName, dailyStep, dailyRound, eraGap, eras,
  frequencyBand, randomRound, outcome, submitGuess, guessLimit,
} from "./scriptleRound.ts";

const people = makeRoster(sections);
const person = label => people.find(p => p.label === label);

test("Scriptle has 13 distinct pilot profiles and no identical six-clue combinations", () => {
  assert.equal(people.length, 13);
  assert.equal(new Set(people.map(p => p.id)).size, people.length);
  assert.equal(new Set(people.map(p => p.label)).size, people.length);
  for (const p of people) {
    assert.match(p.story, / \d+:\d+/);
    assert.ok(eras.includes(p.era));
    assert.ok(p.letters > 0);
    for (const guess of people) {
      const clues = compare(guess, p);
      assert.equal(Object.values(clues).every(value => value === "match"), guess.id === p.id);
      assert.equal(clues.section === "partial", guess.section !== p.section && guess.testament === p.testament);
      assert.equal(clues.section === "different", guess.testament !== p.testament);
      assert.equal(clues.name === "match", guess.id === p.id);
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

test("the story sets the section and testament", () => {
  assert.deepEqual(compare(person("Paul"), person("Peter")), { section: "partial", name: "later", era: "earlier", length: "more", frequency: "match", gender: "match" });
  assert.deepEqual(compare(person("Moses"), person("John the Baptist")), { section: "different", name: "earlier", era: "later", length: "more", frequency: "lower", gender: "match" });
  assert.deepEqual(compare(person("Moses"), person("Miriam")), { section: "match", name: "earlier", era: "match", length: "more", frequency: "lower", gender: "different" });
  assert.equal(person("Jonah").section, "Minor Prophets");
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

test("the passage start determines the era even with a stale profile", () => {
  const originalIds = people.map(person => person.id);
  function eraFor(story) {
    const profile = { ...people[0], id: "test", label: "Test", story, era: "Early church" };
    return makeRoster(sections, { originalIds, profiles: [profile] }).at(-1).era;
  }
  assert.equal(eraFor("Genesis 11:25–26"), "Beginnings");
  assert.equal(eraFor("Genesis 11:26"), "Patriarchs");
  assert.equal(eraFor("2 Kings 24:20"), "Kings");
  assert.equal(eraFor("2 Kings 25:1"), "Exile and return");
  assert.throws(() => eraFor("Job 1:1"), /Missing Scriptle era rule/);
  assert.throws(() => eraFor("Genesis 11"), /Invalid Scriptle story/);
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

test("Daily visits every entry, including on dates before 1970, and small pools behave safely", () => {
  for (const [size, step] of [[1, 5], [13, 5], [210, 11], [229, 5], [250, 7]]) {
    const pool = Array.from({length: size}, (_, i) => ({id: String(i)}));
    assert.equal(dailyStep(size), step);
    const cycle = pool.map((_, i) => dailyRound(pool, i - size).answer);
    assert.equal(new Set(cycle).size, size);
    for (const [day, answer] of cycle.entries()) assert.equal(dailyRound(pool, day).answer, answer);
  }
  assert.throws(() => dailyRound([], 0), /Empty/);
  assert.throws(() => randomRound([]), /Empty/);
  assert.equal(randomRound([people[0]], people[0]).answer, people[0]);
});

test("a shared alias needs an explicit choice even when an exact label comes first", () => {
  const candidates = [
    { id: "one", label: "Azariah", aliases: ["Uzziah"] },
    { id: "two", label: "Azariah (Abednego)", aliases: ["Azariah", "Abednego"] },
  ];
  for (const pool of [candidates, [...candidates].reverse()]) {
    assert.equal(resolveName(pool, "  AZARIAH ").selected, undefined);
    assert.equal(resolveName(pool, "Azariah", "two").selected.id, "two");
    assert.equal(resolveName(pool, "Uzziah", "two").selected, undefined);
    assert.equal(resolveName(pool, "Abednego").selected.id, "two");
  }
});

test("name arrows use the displayed name, including qualifiers, independently of aliases", () => {
  const paul = person("Paul"), peter = person("Peter");
  assert.equal(compare(peter, paul).name, "earlier");
  assert.equal(compare(paul, peter).name, "later");
  assert.equal(initial(paul), initial(peter));
  assert.equal(resolveName(people, "Cephas").selected, peter);
  assert.equal(compare(resolveName(people, "Cephas").selected, paul).name, "earlier");
  assert.equal(compare(peter, peter).name, "match");
  const joseph = person("Joseph (son of Jacob and Rachel)");
  const other = { ...joseph, id: "other", label: "Joseph (husband of Mary)" };
  assert.equal(compare(joseph, other).name, "earlier");
  assert.equal(compare(other, joseph).length, "match");
  assert.deepEqual(Object.keys(compare(peter, paul)), ["name", "length", "gender", "section", "era", "frequency"]);
});

test("era proximity follows the selected story in either direction", () => {
  const early = person("Peter"), late = person("Paul");
  assert.equal(eraGap(early, late), 1);
  assert.equal(eraGap(late, early), -1);
  assert.equal(eraGap(early, early), 0);
  assert.ok(eraGap(person("Noah"), early) > 1);
});

test("preview requires distinct identities and names but accepts otherwise identical clue sets", () => {
  const originalIds = people.map(p => p.id);
  const other = { ...people[0], id: "other", label: "Test", verses: people[0].verses + 1 };
  assert.equal(makeRoster(sections, { originalIds, profiles: [other] }).length, 14);
  for (const profile of [{ ...other, label: "PAUL" }, { ...other, id: people[0].id }]) {
    assert.throws(() => makeRoster(sections, { originalIds, profiles: [profile] }), /Duplicate/);
  }
  assert.throws(() => makeRoster(sections, { originalIds: originalIds.reverse(), profiles: [] }), /pilot order/);
});

const path = new URL("../../staging-assets/games/scriptle.v1.json", import.meta.url);
const preview = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined;
const expanded = makeRoster(sections, preview);
const skip = preview ? false : "No local Scriptle preview";

test("the local roster keeps all 13 originals, supports each reading, and has distinct six-clue profiles", { skip }, () => {
  assert.equal(expanded.length, 210);
  assert.ok(preview.profiles.every(p => !("era" in p)));
  assert.deepEqual(expanded.slice(0, people.length), people);
  const readings = new Set();
  for (const [i, p] of expanded.entries()) {
    assert.ok(parseCitation(p.story, "KJV"), p.story);
    readings.add(p.story);
    assert.ok(!("role" in p || "roleRef" in p), p.id);
    for (const other of expanded.slice(i + 1)) {
      assert.ok(Object.values(compare(p, other)).some(value => value !== "match"), p.id + " / " + other.id);
    }
    assert.equal(resolveName(expanded, p.label, p.id).selected, p);
  }
  assert.equal(readings.size, 199);
  assert.ok(!expanded.some(p => ["Elisha", "Ruth", "Job", "Philip", "Rehoboam", "Artaxerxes", "Azariah"].includes(p.label.split(" ")[0])));
});

test("every arrow follows the picker order, including all seven same-initial pairs with five identical clues", { skip }, () => {
  const sorted = [...expanded].sort(compareNames);
  let tied = 0;
  for (const [i, first] of sorted.entries()) {
    assert.equal(compare(first, first).name, "match");
    for (const second of sorted.slice(i + 1)) {
      const { name, ...otherClues } = compare(first, second);
      assert.equal(name, "later");
      assert.equal(compare(second, first).name, "earlier");
      if (initial(first) === initial(second) && Object.values(otherClues).every(value => value === "match")) tied++;
    }
  }
  assert.equal(tied, 7);
  const shem = sorted.find(p => p.label === "Shem"), seth = sorted.find(p => p.label === "Seth");
  assert.equal(compare(seth, shem).name, "later");
  assert.equal(compare(shem, seth).name, "earlier");
});

test("all enabled labels and aliases resolve by ID without guessing between namesakes", { skip }, () => {
  const ambiguous = new Map();
  for (const p of expanded) {
    for (const name of [p.label, ...p.aliases ?? []]) {
      const { exact, selected } = resolveName(expanded, name);
      assert.ok(exact.includes(p));
      assert.ok(findChoices(expanded, name.replace(/[^a-z0-9]+/gi, " ")).includes(p));
      if (exact.length === 1) assert.equal(selected, p);
      else {
        assert.equal(selected, undefined);
        ambiguous.set(name, exact.length);
      }
    }
  }
  assert.deepEqual(Object.fromEntries(ambiguous), { Saul: 2, Joseph: 2, John: 3, Mary: 3 });
});

test("both modes use the same 210 IDs and each round can end on the sixth guess", { skip }, () => {
  const start = localDay(new Date(2026, 11, 30));
  const daily = new Set(), unlimited = new Set();
  for (const [i, answer] of expanded.entries()) {
    const day = start + i;
    const person = dailyRound(expanded, day).answer;
    daily.add(person.id);
    assert.equal(dailyRound(expanded, day + expanded.length).answer, person);
    unlimited.add(randomRound(expanded, undefined, () => (i + .5) / expanded.length).answer.id);
    const others = expanded.filter(p => p !== answer);
    const round = others.slice(0, 5).reduce(submitGuess, { answer, guesses: [] });
    assert.equal(outcome(submitGuess(round, answer)), "won");
    assert.equal(outcome(submitGuess(round, others[5])), "lost");
    assert.equal(submitGuess(round, others[0]), round);
    for (const [j, expected] of others.entries()) {
      assert.equal(randomRound(expanded, answer, () => (j + .5) / others.length).answer, expected);
    }
  }
  assert.equal(daily.size, expanded.length);
  assert.deepEqual(unlimited, daily);
});
