import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";
import { buildExercises, buildVocabularyModel, filterPractice, practiceSample } from "../../app/shared/scripture/greek-learning-course.ts";
import { day, deferStudyReferences, dueWords, finishBatch, initialProgress, introduce, parseProgress, progressSummary,
  recordFirstReview, setStartingUnit } from "../../app/shared/scripture/greek-learning-progress.ts";

const json = async path => JSON.parse(await readFile(new URL("../../staging-assets/scripture/" + path, import.meta.url)));
const course = await json("strongs/greek-vocabulary/v1/course.json");
const [dictionary, usage] = await Promise.all([json("strongs/greek.v2.json"), json("strongs/scs/v1/greek.json")]);
const model = buildVocabularyModel(course, dictionary, usage);
const now = Date.UTC(2026, 11, 29);

test("makes 20 scored placement questions and retains all 275 course units", () => {
  const unit = course.units[0];
  const placement = buildExercises(model, unit.ids, 0, true);
  assert.equal(model.order.length, 5473);
  assert.equal(course.units.length, 275);
  assert.deepEqual(placement.studyOnly, []);
  assert.deepEqual(placement.exercises.map(({ id }) => id), unit.ids);
  for (const exercise of placement.exercises) {
    assert.equal(exercise.kind, "choice");
    assert.equal(exercise.optionIds.filter(id => id === exercise.id).length, 1);
    assert(exercise.optionIds.length >= 2);
  }
});

test("avoids the shared negation pair and retains the reviewed KJV blank", () => {
  const result = buildExercises(model, ["G3756", "G3361", "G3962", "G1680", "G2076", "G4675"]);
  for (const exercise of result.exercises) {
    assert(!(exercise.optionIds.includes("G3756") && exercise.optionIds.includes("G3361")));
  }
  const hope = result.exercises.find(exercise => exercise.kind === "blank" && exercise.id === "G1680");
  assert.equal(hope?.blank.reference, "ACT.2.26");
});

test("keeps learning position and later-review credit separate and restores a checked export", () => {
  const id = "G2532";
  const start = introduce(initialProgress(course), [id], now);
  assert.deepEqual(dueWords(start, now), []);
  const firstGroup = finishBatch(start, course.units[0], course);
  assert.equal(firstGroup.unit, 1);
  assert.equal(firstGroup.batch, 1);
  assert.equal(finishBatch(firstGroup, course.units[0], course).unit, 2);
  assert.deepEqual(parseProgress(JSON.stringify(firstGroup), model), firstGroup);

  const moved = setStartingUnit(firstGroup, 103);
  assert.equal(moved.batch, 0);
  assert.deepEqual(moved.words, firstGroup.words);
  assert.equal(progressSummary(model, moved, "wordsOfJesus").words, 0);
  const missed = recordFirstReview(moved, id, false, now + day);
  assert.deepEqual(dueWords(missed, now + day), []);
  assert.deepEqual(dueWords(missed, now + day * 2), [id]);
  const retry = recordFirstReview(missed, id, true, now + day);
  assert.equal(retry, missed);
  const learned = recordFirstReview(missed, id, true, now + day * 2);
  const stats = progressSummary(model, learned, "wordsOfJesus");
  assert.deepEqual([stats.words, stats.attempts, stats.correct], [1, 2, 1]);
  assert.equal(stats.coverage, 1959 / 28589);
  assert.equal(learned.words[id].dueAt, now + day * 5);
  assert.throws(() => parseProgress('{"format":1}', model), /progress file/u);
  assert.throws(() => parseProgress(JSON.stringify({ ...learned, words: { G9999: learned.words[id] } }), model), /incomplete/u);
});

test("filters practice inside its selected pool and keeps study-only deferrals out of accuracy counts", () => {
  const current = course.units[0].ids;
  const learned = new Set(["G1680"]);
  const loop = filterPractice(model, "current-and-learned", current, learned, "", "");
  assert.equal(loop.length, 21);
  assert(filterPractice(model, "words-of-jesus", current, learned, "MAT", "Noun").includes("G3962"));
  assert(!filterPractice(model, "words-of-jesus", current, learned, "", "").includes("G1680"));
  assert(filterPractice(model, "new-testament", current, learned, "ACT", "Noun").includes("G1680"));
  const sampled = practiceSample(loop, 11);
  assert.equal(new Set(sampled).size, 10);
  assert(sampled.every(id => loop.includes(id)));
  const progress = introduce(initialProgress(course), ["G1680"], now, true);
  const deferred = deferStudyReferences(progress, ["G1680"], now);
  assert.deepEqual(dueWords(deferred, now), []);
  assert.deepEqual(dueWords(deferred, now + day), ["G1680"]);
  assert.equal(deferred.words.G1680.firstAttempts, 0);
});
