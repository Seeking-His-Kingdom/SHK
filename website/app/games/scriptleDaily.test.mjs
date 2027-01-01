import assert from "node:assert/strict";
import test from "node:test";
import { sections } from "./bookOrder.ts";
import { dailyRound, guessLimit, makeRoster, outcome, submitGuess } from "./scriptleRound.ts";
import { restoreScriptle, scriptleDay } from "./scriptleDaily.ts";
import roster from "../../staging-assets/games/scriptle.v1.json" with { type: "json" };

const people = makeRoster(sections, roster);
const date = "2027-01-01";
const fresh = dailyRound(people, scriptleDay(date));

test("the same calendar date always selects the same Scriptle, including leap day and year boundaries", () => {
  for (const [before, after] of [["2026-12-31", date], ["2028-02-28","2028-02-29"], ["2028-02-29","2028-03-01"]]) {
    assert.equal(scriptleDay(after), scriptleDay(before) + 1);
    const prior = restoreScriptle(people, before, null);
    assert.notEqual(prior.answer.id, restoreScriptle(people, after, null).answer.id);
    assert.deepEqual(prior, restoreScriptle(people, before, "[]"));
  }
});

test("restoring guesses reproduces an unfinished, won or lost Daily round", () => {
  const wrong = people.filter(p => p !== fresh.answer).slice(0, guessLimit);
  for (const [guesses, status] of [[wrong.slice(0,2),"playing"],[[wrong[0],fresh.answer],"won"],[wrong,"lost"]]) {
    const round = restoreScriptle(people, date, JSON.stringify(guesses.map(p => p.id)));
    assert.deepEqual(round, guesses.reduce(submitGuess, fresh));
    assert.equal(outcome(round), status);
  }
});

test("invalid, repeated, unknown and post-win guesses reset only the invalid round", () => {
  const other = people.find(p => p !== fresh.answer);
  for (const saved of ["{", "null", "{}", '["missing"]', JSON.stringify([other.id,other.id]),
    JSON.stringify([fresh.answer.id,other.id]), JSON.stringify(people.slice(0,7).map(p => p.id))]) {
    assert.deepEqual(restoreScriptle(people, date, saved), fresh);
  }
});
