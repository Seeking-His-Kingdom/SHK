import snapshot from "../../staging-assets/scripture/curated/trivia.v1.json" with { type: "json" };
import assert from "node:assert/strict";
import test from "node:test";
import { books } from "./bookOrder.ts";
import { existsSync, readFileSync } from "node:fs";
import { URL } from "node:url";
import { aiQuestions, questionsWithPreview } from "./triviaAI.ts";
import { humanQuestions } from "./triviaHuman.ts";
import { templateQuestions } from "./triviaTemplates.ts";
import { playable, correct, dailySet, findChoices } from "./triviaRound.ts";
import { checkReleaseTrivia, hasTriviaException } from "../../scripts/release-trivia.mjs";

const pool = playable(humanQuestions, templateQuestions, aiQuestions);
const path = new URL("../../staging-assets/games/trivia-extra.v1.json", import.meta.url);
const preview = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined;
const combined = playable(humanQuestions, templateQuestions, questionsWithPreview(preview));

test("only v0.3.0 and v0.3.1 can use the same unchanged Trivia bank", () => {
  const supplement = readFileSync(path);
  checkReleaseTrivia(snapshot, supplement);
  const bank = snapshot.metadata.sources.trivia.sha256;
  for (const version of ["v0.3.0", "v0.3.1"]) {
    assert(hasTriviaException(version, bank));
    assert(!hasTriviaException(version, "other"));
  }
  assert(!hasTriviaException("v0.3.2", bank));
  assert(!hasTriviaException("v0.4.0", bank));
  const templates = snapshot.templates.map((q, i) => i === 0 ? { ...q, prompt: q.prompt + " edit" } : q);
  assert.throws(() => checkReleaseTrivia({ ...snapshot, templates }, supplement));
  assert.throws(() => checkReleaseTrivia({ ...snapshot, ai: [...snapshot.ai, snapshot.ai[0]] }, supplement));
  assert.throws(() => checkReleaseTrivia(snapshot, "{}"));
});

test("Trivia requires the matching base revision for local additions", () => {
  assert.throws(() => questionsWithPreview({ baseSha256: "stale", questions: [] }), /Regenerate/);
  assert.deepEqual(questionsWithPreview(), snapshot.ai);
});

test("the combined playtest serves all four formats without private draft links", { skip: !preview }, () => {
  assert.equal(preview.questions.length, 240);
  assert.equal(combined.length, 450);
  assert.deepEqual(["Multiple choice", "Select multiple", "True or false", "Search"]
    .map(format => combined.filter(q => q.format === format).length), [391, 23, 21, 15]);
  for (const q of preview.questions) {
    assert.equal(q.origin, "AI");
    assert.equal(q.review, "pending");
    assert.ok(!("draft_subject" in q));
  }
});

test("the expanded Daily cycle uses five books per day and all 450 questions in 90 days", { skip: !preview }, () => {
  const days = Array.from({ length: 90 }, (_, i) => dailySet(combined, 20800 + i));
  for (const day of days) {
    assert.equal(new Set(day.map(q => q.source.split(/ \d+:/)[0].replace(/^Psalm$/, "Psalms"))).size, 5);
  }
  assert.equal(new Set(days.flat().map(q => q.id)).size, 450);
  assert.deepEqual(dailySet(combined, 20890), days[0]);
});

test("one pool includes every eligible source and preserves its review status", () => {
  assert.equal(templateQuestions.length, 10);
  assert.equal(aiQuestions.length, snapshot.ai.length);
  const exception = hasTriviaException(snapshot.metadata.targetVersion, snapshot.metadata.sources.trivia.sha256);
  assert.ok(aiQuestions.every(q => q.origin === "AI" && (snapshot.metadata.deploymentTarget === "staging" || q.review === "approved" || exception)));
  assert.ok(templateQuestions.every(q => q.origin === "Template"));
  assert.ok(humanQuestions.every(q => q.origin === "Human"));
  assert.deepEqual(pool, [
    ...humanQuestions.filter(q => q.review === "approved"),
    ...templateQuestions,
    ...snapshot.ai,
  ]);
});

test("pending submissions and misplaced rows stay out even when the export has no AI questions", () => {
  const pending = { ...templateQuestions[0], origin: "Human", review: "pending" };
  const approved = { ...pending, id: "approved", review: "approved" };
  const misplaced = { ...approved, id: "misplaced", origin: "AI" };
  assert.deepEqual(playable([pending, approved, misplaced], [misplaced], [pending]), [approved]);
  assert.deepEqual(playable([pending], templateQuestions, []), templateQuestions);
});

test("each playtest question has a KJV passage, unique choices and a working key", () => {
  const items = combined;
  assert.equal(new Set(items.map(q => q.id)).size, items.length);
  assert.equal(new Set(items.map(q => q.prompt)).size, items.length);
  const covered = new Set();
  for (const q of items) {
    const ref = /^(.+) ([1-9]\d*):([1-9]\d*)(?:–([1-9]\d*))?$/.exec(q.source);
    assert.ok(ref && (!ref[4] || +ref[4] > +ref[3]), q.id);
    const book = ref[1] === "Psalm" ? "Psalms" : ref[1];
    assert.ok(books.includes(book), q.source);
    if (q.origin === "AI") covered.add(book);
    assert.equal(q.edition, "KJV");
    assert.ok(q.explanation.trim().length && q.prompt.trim().length, q.id);
    assert.equal(new Set(q.choices.map(c => c.label)).size, q.choices.length, q.id);
    assert.equal(new Set(q.choices.map(c => c.id)).size, q.choices.length, q.id);
    assert.equal(new Set(q.answers).size, q.format === "Select multiple" ? 2 : 1, q.id);
    assert.ok(q.answers.every(id => q.choices.some(c => c.id === id)), q.id);
    assert.ok(correct(q, [...q.answers].reverse()), q.id);
    assert.ok(!correct(q, [q.choices.find(c => !q.answers.includes(c.id)).id]), q.id);
    if (q.format === "Search") {
      const answer = q.choices.find(c => c.id === q.answers[0]);
      assert.ok(findChoices(q.choices, answer.label.split(" ")[0]).includes(answer), q.id);
    }
    if (q.origin === "Template") {
      assert.ok(q.prompt.replace("____", q.answers[0]).endsWith(q.explanation), q.id);
      if (!q.prompt.includes("____")) assert.ok(q.source.startsWith(q.answers[0] + " "), q.id);
    }
  }
  if (aiQuestions.length === 200) assert.equal(covered.size, books.length);
});

test("Daily replays the same five and cycles through the entire pool before repeating", () => {
  const days = Array.from({ length: Math.ceil(pool.length / 5) }, (_, i) => dailySet(pool, 20800 + i));
  assert.ok(days.every(day => day.length === 5));
  assert.deepEqual(dailySet(pool, 20800), days[0]);
  const cycle = days.flat().slice(0, pool.length);
  assert.equal(new Set(cycle.map(q => q.id)).size, pool.length);
  assert.deepEqual(new Set(cycle), new Set(pool));
});
