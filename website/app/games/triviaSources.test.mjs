import snapshot from "../../staging-assets/scripture/curated/trivia.v1.json" with { type: "json" };
import assert from "node:assert/strict";
import test from "node:test";
import { books } from "./bookOrder.ts";
import { aiQuestions } from "./triviaAI.ts";
import { humanQuestions } from "./triviaHuman.ts";
import { templateQuestions } from "./triviaTemplates.ts";
import { playable, correct, dailySet, findChoices } from "./triviaRound.ts";

const pool = includeAI => playable(humanQuestions, templateQuestions, aiQuestions, includeAI);

test("AI drafts require opt-in and human submissions require approval", () => {
  assert.equal(templateQuestions.length, 10);
  assert.equal(aiQuestions.length, snapshot.ai.length);
  assert.ok(aiQuestions.every(q => q.origin === "AI" && (snapshot.metadata.deploymentTarget === "staging" || q.review === "approved")));
  assert.ok(templateQuestions.every(q => q.origin === "Template"));
  assert.ok(humanQuestions.every(q => q.origin === "Human"));
  assert.equal(pool(true).length - pool(false).length, aiQuestions.length);
  assert.ok(pool(false).every(q => q.origin !== "AI"));
  const pending = { ...templateQuestions[0], origin: "Human", review: "pending" };
  const approved = { ...pending, id: "approved", review: "approved" };
  for (const enabled of [true, false]) {
    assert.deepEqual(playable([pending, approved, aiQuestions[0]], [aiQuestions[0]], [], enabled), [approved]);
  }
});

test("each playtest question has a KJV passage, unique choices and a working key", () => {
  const items = [...templateQuestions, ...aiQuestions];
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

test("Daily cycles through every eligible question before repeating", () => {
  for (const enabled of [false, true, false]) {
    const items = pool(enabled);
    const cycle = Array.from({ length: Math.ceil(items.length / 5) }, (_, i) =>
      dailySet(items, 20800 + i)).flat().slice(0, items.length);
    assert.equal(new Set(cycle.map(q => q.id)).size, items.length);
    if (!enabled) assert.ok(cycle.every(q => q.origin !== "AI"));
  }
});
