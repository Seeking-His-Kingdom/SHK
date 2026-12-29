import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";
import { buildHebrewVocabulary, hebrewAlphabetPath, hebrewVocabularyPath, validateHebrewAlphabet } from "../../scripts/hebrew-vocabulary.mjs";
import { serializeGreekVocabulary } from "../../scripts/greek-vocabulary.mjs";
import { buildExercises, buildVocabularyModel, filterPractice } from "../../app/shared/scripture/greek-learning-course.ts";
import { day, dueWords, finishBatch, initialProgress, introduce, parseProgress, progressSummary,
  recordFirstReview } from "../../app/shared/scripture/greek-learning-progress.ts";

const read = path => readFile(new URL("../../staging-assets/" + path, import.meta.url));
const json = async path => JSON.parse(await read(path));
const [course, dictionary, usage] = await Promise.all([
  json(hebrewVocabularyPath), json("scripture/strongs/hebrew.v2.json"), json("scripture/strongs/scs/v1/hebrew.json"),
]);
const model = buildVocabularyModel(course, dictionary, usage);
const torahBooks = new Set(["GEN", "EXO", "LEV", "NUM", "DEU"]);

test("regenerates the complete Hebrew course from all pinned chapter and word-link assets", async () => {
  assert.equal(serializeGreekVocabulary(await buildHebrewVocabulary(json, read)), (await read(hebrewVocabularyPath)).toString("utf8"));
  const guide = validateHebrewAlphabet(await json(hebrewAlphabetPath));
  assert.equal(guide.letters.length, 22);
  assert.equal(guide.vowels.length, 8);
});

test("ranks the complete pool by Torah occurrences first and Old Testament occurrences thereafter", () => {
  const rows = Object.entries(usage).map(([id, books]) => ({
    id, torah: books.filter(([book]) => torahBooks.has(book)).reduce((sum, row) => sum + row[1], 0),
    whole: books.reduce((sum, row) => sum + row[1], 0),
  }));
  const compare = scope => (a, b) => b[scope] - a[scope] || a.id.localeCompare(b.id);
  const first = rows.filter(row => row.torah > 0).sort(compare("torah"));
  const rest = rows.filter(row => row.torah === 0).sort(compare("whole"));
  assert.deepEqual(course.totals, {
    torah: { entries: 3396, occurrences: 57594 }, oldTestament: { entries: 8574, occurrences: 226772 },
  });
  assert.deepEqual(model.order, [...first, ...rest].map(row => row.id));
  assert.equal(course.units.length, 429);
  assert(course.units.slice(0, 170).every(unit => unit.stage === "torah"));
  assert(course.units.slice(170).every(unit => unit.stage === "remaining-old-testament"));
  assert.deepEqual([course.units[169].ids.length, course.units[428].ids.length], [16, 18]);
  for (const { id, torah, whole } of rows) {
    assert.deepEqual(model.terms.get(id).weights, { torah, oldTestament: whole });
  }
});

test("provides 20 scored placement choices, reviewed context and study-only fallbacks", () => {
  const ids = course.units[0].ids;
  const placement = buildExercises(model, ids, 0, true);
  assert.deepEqual(placement.studyOnly, []);
  assert.deepEqual(placement.exercises.map(exercise => exercise.id), ids);
  for (const exercise of placement.exercises) {
    assert.equal(exercise.kind, "choice");
    assert.equal(exercise.optionIds.filter(id => id === exercise.id).length, 1);
    const headwords = exercise.optionIds.map(id => model.headwordKey(model.terms.get(id).headword));
    assert.equal(new Set(headwords).size, headwords.length);
    assert(!(exercise.optionIds.includes("H0559") && exercise.optionIds.includes("H1696")));
  }
  const { exercises } = buildExercises(model, ["H0430", "H6726"]);
  assert.deepEqual(exercises.map(exercise => exercise.blank?.reference), ["GEN.1.1", "2SA.5.7"]);
  const studyOnlyId = course.items.find(item => !item.choiceCandidates.length && !item.contextBlanks).id;
  assert.deepEqual(buildExercises(model, [studyOnlyId]), { exercises: [], studyOnly: [studyOnlyId] });
});

test("filters Torah books and keeps Hebrew progress and coverage separate from Greek", async () => {
  const first = course.units[0];
  const pool = (key, book = "", part = "") => filterPractice(model, key, first.ids, new Set(), book, part);
  assert.equal(pool("torah").length, 3396);
  assert.equal(pool("old-testament").length, 8574);
  assert(!pool("torah").includes("H1732"));
  assert(pool("old-testament", "RUT", "Proper Name Masculine").includes("H1732"));
  assert.deepEqual(pool("torah", "RUT"), []);
  assert(pool("torah", "GEN", "Noun Feminine").includes("H0776"));

  const now = Date.UTC(2026, 11, 29);
  const progress = finishBatch(introduce(initialProgress(course), ["H3068", "H1732"], now), first, course);
  assert.deepEqual([progress.unit, progress.batch], [1, 1]);
  assert.deepEqual(dueWords(progress, now), []);
  assert.deepEqual(dueWords(progress, now + day), ["H1732", "H3068"]);
  const learned = recordFirstReview(recordFirstReview(progress, "H3068", true, now + day), "H1732", true, now + day);
  assert.deepEqual(parseProgress(JSON.stringify(learned), model), learned);
  const torah = progressSummary(model, learned, "torah");
  const whole = progressSummary(model, learned, "oldTestament");
  assert.equal(torah.words, 1);
  assert.equal(torah.coverage, model.terms.get("H3068").weights.torah / 57594);
  assert.equal(whole.words, 2);
  assert.equal(whole.coverage,
    (model.terms.get("H3068").weights.oldTestament + model.terms.get("H1732").weights.oldTestament) / 226772);
  const greek = await json("scripture/strongs/greek-vocabulary/v1/course.json");
  assert.throws(() => parseProgress(JSON.stringify(initialProgress(greek)), model), /Hebrew vocabulary progress/u);
});
