import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { URL } from "node:url";
import { buildExercises, buildPracticeQuestion, buildVocabularyModel, filterPractice, studyMeaning, wordPrompt }
  from "../../app/shared/scripture/greek-learning-course.ts";
import { initialPractice, practiceCourse, practiceSummary, readPracticeProgress, recordStudyAnswer, remainingInRound,
  startDailyReview, startStudyRound } from "../../app/shared/scripture/vocabulary-practice.ts";

const read = path => JSON.parse(readFileSync(new URL("../../" + path, import.meta.url), "utf8"));
const scripture = path => read("staging-assets/scripture/" + path + ".json");
const snapshot = read("app/data/greek-learner-meanings.v1.json");
const inputs = ["greek-vocabulary/v1/course", "greek.v2", "scs/v1/greek"].map(file => scripture("strongs/" + file));
const original = practiceCourse(buildVocabularyModel(...inputs));
const model = buildVocabularyModel(...inputs, snapshot);
const course = practiceCourse(model);
const roster = [...original.scorable];
const day = 21002;
const term = id => model.terms.get(id);
const options = q => q.kind === "context" ? q.fallback.optionIds : q.optionIds;

test("the Greek snapshot follows the first 1,000 eligible IDs, without changing course identity or later teaching", () => {
  assert.deepEqual(Object.keys(snapshot.words), roster.slice(0, 1000));
  assert.equal(model.order.indexOf(roster[999]), 1016);
  assert.deepEqual(course.scorable, original.scorable);
  assert.deepEqual(course.references, original.references);
  assert.equal(course.references.length, 46);
  assert.deepEqual(filterPractice(model, "first-thousand", [], new Set(), "", ""),
    roster.slice(0, 1000).filter(id => !course.paused.has(id)));
  for (const id of model.order) {
    const prior = original.model.terms.get(id);
    assert.deepEqual(term(id).weights, prior.weights);
    assert.equal(term(id).definition, prior.definition);
    if (!term(id).learner && !course.paused.has(id)) assert.equal(term(id).clue, prior.clue);
  }
  assert.throws(() => buildVocabularyModel(...inputs, { ...snapshot, revision: "different" }), /revision/);
  assert.equal(term("G3004").clue, "to say");
  assert.equal(term("G3361").clue, "not");
  assert.equal(buildPracticeQuestion(model, "G2532", roster.slice(0, 20), 0, 14).answer, "and");
  assert.equal(wordPrompt(term("G0846")), "αὐτός, αὐτή, αὐτό");
  assert.equal(wordPrompt(term("G1768")), "ἐνενήκοντα ἐννέα (whole phrase)");
  assert.equal(wordPrompt(term("G5399")), "φοβέομαι");
  assert.equal(studyMeaning(term("G2983")), "to take · to receive");
});

test("screened blanks match the exact KJV text and single Strong’s link, and remain reachable", () => {
  const seen = new Set();
  for (const [id, row] of Object.entries(snapshot.words)) {
    if (!row.examples) continue;
    for (const b of row.examples) {
      const [book, chapter, label] = b.reference.split(".");
      const path = book + "/" + chapter.padStart(3, "0");
      const verse = scripture("kjv/" + model.course.readingRevision + "/" + path).verses.find(v => v.label === label);
      assert.equal(verse.text.slice(b.start, b.end), b.text);
      assert.ok(scripture("strongs/kjv-greek/v1/" + path).verses[label].some(link =>
        link.start === b.start && link.end === b.end && link.ids.length === 1 && link.ids[0] === id));
    }
    for (let i = 0; i < row.examples.length * 3; i++) {
      const q = buildPracticeQuestion(model, id, roster.slice(0, 1000), i, i + 15);
      if (row.family) assert.equal(q.kind, "blank");
      if (q.kind !== "blank") continue;
      assert.ok(q.optionIds.every(other => other === id || q.blank.distractors.includes(other)));
      seen.add(q.blank.reference);
    }
  }
  assert.equal(seen.size, 105);
});

test("all exclusions work both ways and every scheduled word has a fair choice through and beyond the cutoff", () => {
  for (const [id, row] of Object.entries(snapshot.words)) {
    for (const other of row.avoid ?? []) {
      assert.ok(model.overlaps.get(id).has(other));
      assert.ok(model.overlaps.get(other).has(id));
    }
  }
  for (let i = 0; i < roster.length; i++) {
    const id = roster[i];
    const pool = roster.slice(i - i % 20, i - i % 20 + 20);
    if (course.paused.has(id)) {
      assert.equal(buildPracticeQuestion(model, id, pool, 0, 7, true), null);
      assert.equal(buildExercises(model, [id], 0, true).exercises.length, 0);
      continue;
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      const q = buildPracticeQuestion(model, id, pool, attempt, i + 72, true);
      assert.ok(q, id);
      const ids = options(q);
      assert.ok(ids.length >= 2 && ids.includes(id));
      assert.equal(new Set(ids).size, ids.length);
      assert.ok(ids.every(other => !course.paused.has(other)));
      if (term(id).learner?.formOnly) assert.ok(["choice", "reverse"].includes(q.kind));
      for (const other of ids.filter(other => other !== id)) {
        assert.ok(!model.overlaps.get(id)?.has(other));
        assert.notEqual(wordPrompt(term(other)), wordPrompt(term(id)));
        if (q.answer) assert.ok(!term(other).meanings.has(q.answer.toLowerCase()));
      }
    }
  }
  assert.equal(buildPracticeQuestion(model, "G3756", ["G3756", "G3361"], 1, 15), null);
  assert.equal(buildPracticeQuestion(model, "G2983", ["G2983", "G2192"], 1, 15), null);
  const placement = buildExercises(model, model.course.units[0].ids, 0, true).exercises;
  assert.equal(placement.length, 20);
  assert.equal(placement.find(q => q.id === "G0846").kind, "blank");
});

test("a partial round with a paused word resumes without losing history or counting a skipped answer", () => {
  const held = [...course.paused];
  let saved = initialPractice(original, day, 0, ["G3004", ...held, "G2532"]);
  for (let i = 0; i < 2; i++) {
    saved = startStudyRound(original, saved, day);
    for (const id of saved.round.ids) saved = recordStudyAnswer(original, saved, day, saved.serial, id, true);
  }
  saved = startStudyRound(original, saved, day);
  const real = saved.round.ids[0];
  saved = recordStudyAnswer(original, saved, day, saved.serial, real, true);
  assert.ok(held.includes(remainingInRound(saved.round)));
  const next = readPracticeProgress(JSON.stringify(saved), course, day);
  assert.equal(next.study.length, 20);
  assert.deepEqual(next.words, saved.words);
  assert.deepEqual(next.round.answers, saved.round.answers);
  assert.deepEqual(next.changes, saved.changes);
  assert.ok(next.study.every(id => !course.paused.has(id)));
  assert.ok(!course.paused.has(remainingInRound(next.round)));
  assert.deepEqual(readPracticeProgress(JSON.stringify(next), course, day), next);
  assert.deepEqual(readPracticeProgress(JSON.stringify(next), original, day), next);
});

test("an active daily review keeps earned scores, attempted answers and coverage when a question goes on hold", () => {
  let saved = initialPractice(original, day, 0, [...course.paused]);
  for (let i = 0; i < 20; i++) {
    saved = startStudyRound(original, saved, day);
    for (const id of saved.round.ids) saved = recordStudyAnswer(original, saved, day, saved.serial, id, true);
  }
  saved = startDailyReview(original, saved, day);
  const next = readPracticeProgress(JSON.stringify(saved), course, day);
  assert.equal(next.daily.ids.length, 14);
  assert.deepEqual(next.words, saved.words);
  assert.deepEqual(practiceSummary(course, next, "newTestament"), practiceSummary(original, saved, "newTestament"));
  assert.deepEqual(readPracticeProgress(JSON.stringify(next), course, day), next);
});

test("alternating answers still promote one word at nine of ten, including a mid-round reload", () => {
  let state = initialPractice(course, day, 0, ["G2983"]);
  const clues = new Set();
  for (let i = 0; i < 21 && state.words.G2983?.reviewScore == null; i++) {
    state = startStudyRound(course, state, day);
    for (const id of state.round.ids) {
      const attempt = state.words[id]?.attempts ?? 0;
      const q = buildPracticeQuestion(model, id, state.study, attempt, i + 12, true);
      if (id === "G2983" && q.answer) clues.add(q.answer);
      state = recordStudyAnswer(course, state, day, state.serial, id, id !== "G2983" || attempt > 0);
      state = readPracticeProgress(JSON.stringify(state), course, day);
    }
  }
  assert.deepEqual(clues, new Set(["to take", "to receive"]));
  assert.equal(state.words.G2983.attempts, 10);
  assert.equal(state.words.G2983.reviewScore, 90);
  assert.equal(state.changes.learned.filter(id => id === "G2983").length, 1);
});
