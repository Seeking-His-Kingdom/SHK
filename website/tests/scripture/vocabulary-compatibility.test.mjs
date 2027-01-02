import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { URL } from "node:url";
import { buildPracticeQuestion, buildVocabularyModel, getLinkedBlank } from "../../app/shared/scripture/greek-learning-course.ts";
import * as practice from "../../app/shared/scripture/vocabulary-practice.ts";
import { vocabularySession } from "../../app/shared/scripture/vocabulary-storage.ts";

// Recorded from the v0.3.1 modules and assets at 7a949eaa182f227706259f7724edde8b2a778254.
// Each row pins the course contract and the two synthetic mid-round snapshots, in that order.
// Investigate changes against real released saves before replacing a pin.
const released = {
  greek: [
    "6c2561a64f2d2188d38ab6a81795010d76a036884c42a0a532698157d37b9ea7",
    "b97a6d8e0bd8953263530f2cc9080478cf175bd7a5acc88453582d366df72ae1",
    "2722702e4933c032435464efdb8c79ad360be15fbc78b6e6a6824df17466a9b1",
  ],
  hebrew: [
    "bef0fc321b1d8e03f679325161a8b7023b26fa8be05600590ea7b306b34b78d6",
    "9692ce774b7ed34dafd4019a31b6c944da1d3d3c34bd54eebc14e284dbdeee98",
    "b306a72a83ab74715554d0931f1d879552f5475804b62f72fc60a0d500674ce8",
  ],
};

function loadCourse(language) {
  const read = file => JSON.parse(readFileSync(new URL("../../staging-assets/scripture/strongs/" + file, import.meta.url), "utf8"));
  return practice.practiceCourse(buildVocabularyModel(read(language + "-vocabulary/v1/course.json"),
    read(language + ".v2.json"), read("scs/v1/" + language + ".json")));
}

const day = 21002;
const digest = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");

function courseIdentity({ model, scorable, references }) {
  return digest({
    revision: model.course.revision, units: model.course.units, totals: model.course.totals,
    order: model.order, eligible: [...scorable], references,
    weights: model.order.map(id => model.terms.get(id).weights),
  });
}

// Interrupt both a daily review and a study round. The queue is either preloaded or filled by the course.
function midRound(course, preload) {
  const priority = preload ? [...course.scorable].slice(0, 44) : [];
  let state = practice.initialPractice(course, day, 0, priority);
  for (let i = 0; i < 20; i++) {
    state = practice.startStudyRound(course, state, day);
    for (const id of state.round.ids) {
      state = practice.recordStudyAnswer(course, state, day, state.serial, id, true);
    }
  }
  state = practice.startDailyReview(course, state, day);
  for (const id of state.daily.ids.slice(0, 6)) {
    state = practice.recordDailyAnswer(course, state, day, day, id, true);
  }
  state = practice.startStudyRound(course, state, day);
  for (const id of state.round.ids.slice(0, 3)) {
    state = practice.recordStudyAnswer(course, state, day, state.serial, id, true);
  }
  return state;
}

function snapshot(course, state) {
  return {
    state, review: practice.practiceReviewIds(course, state),
    nextStudy: practice.remainingInRound(state.round), nextReview: practice.remainingInRound(state.daily),
    summaries: Object.keys(course.model.course.totals).map(scope => practice.practiceSummary(course, state, scope)),
  };
}

function memory() {
  const entries = new Map();
  return {
    blocked: false,
    getItem(key) { return entries.get(key) ?? null; },
    setItem(key, raw) {
      if (this.blocked) throw new Error("Quota exceeded");
      entries.set(key, raw);
    },
  };
}

// Mirror the renderer’s pool and salt. Exercise supplementary wording only in the test:
// neither a translation preference nor the display index is part of a progress file.
function pending(course, state) {
  const id = practice.remainingInRound(state.round);
  const pool = [...state.study, ...practice.practiceReviewIds(course, state)];
  const salt = state.serial * 31 + state.round.ids.indexOf(id) + 1;
  return buildPracticeQuestion(course.model, id, pool, state.words[id]?.attempts ?? 0, salt);
}

function proposedDisplay(course, question, index, edition) {
  const q = question?.kind === "context" ? question.fallback : question;
  if (!q) return null;
  const candidates = q.optionIds.map(id => index.get(course.model.language + "/" + id));
  const labels = candidates.map(x => x?.length === 1 ? x[0].trim() : "");
  const keys = labels.map(label => label.toLowerCase());
  if (keys.includes("") || new Set(keys).size !== labels.length) return null;
  return { id: q.id, labels, edition };
}

const greek = loadCourse("greek");
const hebrew = loadCourse("hebrew");
for (const course of [greek, hebrew]) {
  const { language, course: data } = course.model;
  const prefix = "shk." + language + "-vocabulary.progress.v";
  const pins = released[language];
  const current = midRound(course, true);
  const load = raw => practice.readPracticeProgress(raw, course, day);
  const open = store => vocabularySession(course, day, () => store);

  test(language + " preserves v0.3.1 course identity, active answers, next IDs and both coverage measures", () => {
    assert.equal(courseIdentity(course), pins[0]);
    for (const [i, state] of [current, midRound(course, false)].entries()) {
      const before = globalThis.structuredClone(state);
      // The release recorded daily answers but had no separate display history.
      for (const word of Object.values(before.words)) delete word.reviewRecent;
      const expected = snapshot(course, before);
      assert.equal(digest(expected), pins[i + 1]);
      const session = open(memory());
      const backup = JSON.stringify(before, null, 2);
      const restored = session.update(day, () => load(backup), true);
      assert.deepEqual(snapshot(course, restored), expected);
      assert.equal(restored.study.length, 20);
      assert.equal(expected.review.length, 20);
      assert.equal(restored.waiting.length, i ? 0 : 4);
      assert.equal(expected.nextStudy, restored.round.ids[3]);
      assert.equal(expected.nextReview, restored.daily.ids[6]);
      const plusOne = practice.recordStudyAnswer(course, restored, day, restored.serial, expected.nextStudy, true);
      assert.equal(plusOne.changes.studyAnswered, restored.changes.studyAnswered + 1);
      assert.equal(practice.recordStudyAnswer(course, plusOne, day, restored.serial, expected.nextStudy, true), plusOne);
      const reviewed = practice.recordDailyAnswer(course, plusOne, day, day, expected.nextReview, false);
      assert.equal(practice.recordDailyAnswer(course, reviewed, day, day, expected.nextReview, false), reviewed);
      assert.deepEqual(load(JSON.stringify(reviewed, null, 2)), reviewed);
    }
  });

  test(language + " migrates unit backups once, retains reference credit and gives the current save priority", () => {
    const store = memory();
    assert.deepEqual(open(store).progress, practice.initialPractice(course, day));
    const ids = [course.references[0], current.daily.ids[0]];
    const learnedAt = new Date(2026, 0, 3, 12).getTime();
    const v1 = JSON.stringify({
      format: 1, courseRevision: data.revision, unit: 2, batch: 0, completed: [1],
      words: Object.fromEntries(ids.map(id => [id, { introducedAt: learnedAt - 2 * 86400000,
        learnedAt, lastReviewAt: learnedAt, dueAt: learnedAt + 86400000, firstAttempts: 4, correct: 3, interval: 1 }])),
    });
    store.setItem(prefix + "1", v1);
    const migrated = open(store).update(day);
    assert.deepEqual(migrated, load(v1));
    const start = course.model.order.indexOf(data.units[1].ids[0]);
    assert.deepEqual(migrated.study, course.model.order.slice(start).filter(id => course.scorable.has(id) && !ids.includes(id)).slice(0, 20));
    assert.deepEqual(practice.practiceReviewIds(course, migrated), ids.slice(1));
    for (const id of ids) {
      assert.equal(migrated.words[id].attempts, 4);
      assert.equal(migrated.words[id].correct, 3);
      assert.deepEqual(migrated.words[id].recent, []);
      assert.equal(migrated.words[id].reviewScore, 90);
    }
    const totals = practice.practiceSummary(course, migrated, language === "greek" ? "newTestament" : "oldTestament");
    assert.equal(totals.learned, 2);
    assert.equal(totals.scorableLearned, 1);
    assert.equal(store.getItem(prefix + "1"), v1);
    assert.deepEqual(JSON.parse(store.getItem(prefix + "2")), migrated);
    assert.deepEqual(open(store).update(day), migrated);
    store.setItem(prefix + "2", JSON.stringify(current));
    assert.deepEqual(open(store).update(day), current);
    const old = globalThis.structuredClone(current);
    for (const field of ["studyAnswered", "studyCorrect", "studyResults", "checkedIn"]) delete old.changes[field];
    assert.deepEqual(load(JSON.stringify(old)), { ...old, changes: { ...old.changes,
      studyAnswered: 0, studyCorrect: 0, studyResults: {}, checkedIn: false } });
  });

  test(language + " keeps the same credited turn under simulated wording and edition switches", () => {
    const store = memory();
    const session = open(store);
    session.update(day, () => globalThis.structuredClone(current), true);
    const before = store.getItem(prefix + "2");
    const prompt = pending(course, session.progress);
    const choice = prompt.kind === "context" ? prompt.fallback : prompt;
    const entries = new Map(choice.optionIds.map((id, i) => [language + "/" + id, ["fixture " + i]]));
    const key = language + "/" + prompt.id;
    const at = choice.optionIds.indexOf(prompt.id);
    assert.ok(at >= 0);
    for (const edition of ["KJV", "WEB", "KJV"]) {
      entries.set(key, ["changed wording"]);
      const displayed = proposedDisplay(course, pending(course, session.progress), entries, edition);
      assert.equal(displayed.id, prompt.id);
      assert.equal(displayed.labels[at], "changed wording");
      for (const invalid of [undefined, [""], ["first sense", "second sense"], [" FIXTURE " + ((at + 1) % choice.optionIds.length)]]) {
        if (invalid) entries.set(key, invalid);
        else entries.delete(key);
        assert.equal(proposedDisplay(course, prompt, entries, edition), null);
        assert.deepEqual(pending(course, open(store).update(day)), prompt);
        assert.equal(store.getItem(session.key), before);
      }
    }
    assert.equal(courseIdentity(course), pins[0]);
    const accepted = session.update(day, s => practice.recordStudyAnswer(course, s, day, s.serial, prompt.id, true));
    const control = practice.recordStudyAnswer(course, current, day, current.serial, prompt.id, true);
    assert.deepEqual(snapshot(course, accepted), snapshot(course, control));
  });

  test(language + " distinguishes the tenth answer, review misses and completed versus interrupted days", () => {
    const seed = practice.startStudyRound(course, practice.initialPractice(course, day), day);
    const id = seed.round.ids[0];
    const tenth = hits => {
      const words = { [id]: { attempts: 9, correct: hits, recent: Array.from({ length: 9 }, (_, i) => i < hits),
        reviewScore: null, reviewMisses: 0, lastReviewed: null } };
      return practice.recordStudyAnswer(course, { ...seed, words }, day, seed.serial, id, true);
    };
    assert.equal(tenth(7).words[id].reviewScore, null);
    const learned = tenth(8);
    assert.equal(learned.words[id].reviewScore, 90);
    const review = practice.startDailyReview(course, learned, day);
    const once = practice.recordDailyAnswer(course, review, day, day, id, false);
    assert.equal(once.words[id].reviewMisses, 1);
    const next = practice.startDailyReview(course, once, day + 1);
    assert.equal(next.words[id].reviewScore, 90);
    const twice = practice.recordDailyAnswer(course, next, day + 1, day + 1, id, false);
    assert.equal(twice.words[id].reviewScore, null);
    assert.equal(twice.study[0], id);
    assert.deepEqual(twice.changes.returned, [id]);
    const protectedDay = practice.recordDailyAnswer(course, review, day, day, id, true);
    assert.equal(practice.settlePracticeDays(course, protectedDay, day + 1).words[id].reviewScore, 90);
    const expired = practice.recordDailyAnswer(course, review, day + 1, day, id, true);
    assert.deepEqual(expired, practice.settlePracticeDays(course, review, day + 1));
    assert.equal(expired.words[id].reviewScore, 89);
    assert.equal(expired.words[id].attempts, 10);
    assert.equal(practice.settlePracticeDays(course, review, day + 4).words[id].reviewScore, 86);
    const returned = practice.settlePracticeDays(course, review, day + 5);
    assert.equal(returned.words[id].reviewScore, null);
    assert.deepEqual(returned.changes.lapsed, [id]);
    const later = practice.settlePracticeDays(course, returned, day + 6);
    assert.deepEqual(later.changes.lapsed, [id]);
    assert.deepEqual(later.changes.returned, []);
    assert.equal(practice.settlePracticeDays(course, { ...later, changes: { ...later.changes, checkedIn: true } },
      day + 7).changes.lapsed.length, 0);

    let full = current;
    for (const remaining of full.daily.ids.slice(6)) full = practice.recordDailyAnswer(course, full, day, day, remaining, true);
    const checked = current.daily.ids[0];
    assert.equal(practice.settlePracticeDays(course, full, day + 1).words[checked].reviewScore, 100);
    assert.equal(practice.settlePracticeDays(course, current, day + 1).words[checked].reviewScore, 99);
    const absent = practice.settlePracticeDays(course, current, day + 16);
    assert.equal(absent.changes.returned.length, 20);
    assert.deepEqual(new Set(absent.study), new Set(current.daily.ids));
    assert.deepEqual(absent.waiting.slice(0, 4), current.waiting);
    assert.equal(new Set([...absent.study, ...absent.waiting]).size, 44);
    assert.deepEqual(practice.readPracticeProgress(JSON.stringify(absent), course, day + 16), absent);
  });

  test(language + " detects silent order and weight drift, rejects changed eligibility and preserves the original", () => {
    const full = midRound(course, false);
    const order = course.model.order.slice();
    const unseen = order.map((id, i) => [id, i]).filter(([id]) =>
      course.scorable.has(id) && !full.study.includes(id) && !full.words[id]);
    const [[, a], [, b]] = unseen;
    [order[a], order[b]] = [order[b], order[a]];
    const reordered = { ...course, model: { ...course.model, order } };
    assert.deepEqual(practice.readPracticeProgress(JSON.stringify(full), reordered, day), full);
    assert.notEqual(courseIdentity(reordered), pins[0]);
    const terms = new Map(course.model.terms);
    const changed = full.daily.ids[0], term = terms.get(changed);
    const scope = language === "greek" ? "newTestament" : "oldTestament";
    terms.set(changed, { ...term, weights: { ...term.weights, [scope]: term.weights[scope] + 1 } });
    const reweighted = { ...course, model: { ...course.model, terms } };
    assert.notEqual(courseIdentity(reweighted), pins[0]);
    assert.notEqual(practice.practiceSummary(reweighted, full, scope).coverage, practice.practiceSummary(course, full, scope).coverage);
    for (const id of [current.study[0], current.waiting[0], practice.remainingInRound(current.daily)]) {
      const modified = { ...course, scorable: new Set(course.scorable) };
      modified.scorable.delete(id);
      assert.notEqual(courseIdentity(modified), pins[0]);
      assert.throws(() => practice.readPracticeProgress(JSON.stringify(current), modified, day));
    }
    // A learned word outside an active round can silently stop counting toward scorable coverage.
    const learned = current.daily.ids[0];
    const idle = { ...current, daily: null, changes: { ...current.changes, learned: [], studyResults: {} } };
    const restricted = { ...course, scorable: new Set(course.scorable), references: [...course.references, learned] };
    restricted.scorable.delete(learned);
    assert.deepEqual(practice.readPracticeProgress(JSON.stringify(idle), restricted, day), idle);
    assert.equal(practice.practiceReviewIds(restricted, idle).length, practice.practiceReviewIds(course, idle).length - 1);
    assert.notEqual(courseIdentity(restricted), pins[0]);
    const other = course === greek ? hebrew : greek;
    const store = memory();
    const original = JSON.stringify(current);
    for (const raw of ["broken", JSON.stringify({ ...current, courseRevision: "changed" }),
      JSON.stringify(practice.initialPractice(other, day))]) {
      store.setItem(prefix + "2", raw);
      const broken = open(store);
      broken.update(day);
      assert.ok(broken.warning);
      assert.throws(() => load(raw));
      assert.equal(store.getItem(broken.key), raw);
      broken.update(day, () => load(original), true);
      assert.equal(broken.warning, "");
      assert.deepEqual(open(store).progress, current);
    }
  });

  test(language + " retries failed writes but protects a newer save made by another tab", () => {
    const store = memory();
    const local = open(store);
    const remote = open(store);
    local.update(day, () => current);
    assert.deepEqual(remote.update(day), current);
    const id = practice.remainingInRound(current.round);
    store.blocked = true;
    const unsaved = local.update(day, s => practice.recordStudyAnswer(course, s, day, s.serial, id, true));
    assert.ok(local.warning);
    assert.deepEqual(open(store).progress, current);
    store.blocked = false;
    local.update(day);
    assert.equal(local.warning, "");
    assert.deepEqual(remote.update(day), unsaved);
    store.blocked = true;
    const next = practice.remainingInRound(unsaved.round);
    const correct = local.update(day, s => practice.recordStudyAnswer(course, s, day, s.serial, next, true));
    store.blocked = false;
    const incorrect = remote.update(day, s => practice.recordStudyAnswer(course, s, day, s.serial, next, false));
    assert.deepEqual(local.update(day), correct);
    assert.match(local.warning, /changed elsewhere/);
    assert.notDeepEqual(correct, incorrect);
    assert.deepEqual(open(store).progress, incorrect);
    assert.deepEqual(load(JSON.stringify(correct)), correct);
  });

  test(language + " detects unavailable prompts and rejects ambiguous verse links without recording an answer", () => {
    const start = practice.startStudyRound(course, practice.initialPractice(course, day), day);
    const id = start.round.ids[0];
    const saved = JSON.stringify(start);
    const pool = start.study;
    const attempts = Array.from({ length: 3 }, (_, i) => buildPracticeQuestion(course.model, id, pool, i, 32));
    const context = attempts.find(q => q?.kind === "context");
    assert.ok(context);
    const other = context.fallback.optionIds.find(x => x !== id);
    const text = course.model.terms.get(id).renderings[0][0];
    assert.equal(getLinkedBlank(course.model, context, text, [{ start: 0, end: text.length, ids: [id, other] }]), null);
    assert.equal(context.fallback.id, id);
    assert.ok(context.fallback.optionIds.includes(other));

    // Force the only available alternatives to conflict. A null prompt with a pending ID
    // must be treated as a blocked turn, never as an answered or completed round.
    const overlaps = new Map(course.model.overlaps);
    overlaps.set(id, new Set(pool));
    const blocked = { ...course, model: { ...course.model, overlaps } };
    const waiting = practice.startStudyRound(blocked, load(saved), day);
    assert.equal(pending(blocked, waiting), null);
    assert.equal(practice.remainingInRound(waiting.round), id);
    assert.equal(JSON.stringify(waiting), saved);
    assert.equal(pending(course, load(saved)).id, id);
  });
}

test("Greek and Hebrew share a storage provider without crossing keys, restores or histories", () => {
  const store = memory();
  const left = vocabularySession(greek, day, () => store);
  const right = vocabularySession(hebrew, day, () => store);
  assert.notEqual(left.key, right.key);
  left.update(day, () => midRound(greek, true));
  right.update(day, () => midRound(hebrew, false));
  for (const [course, expected] of [[greek, left], [hebrew, right]]) {
    const session = vocabularySession(course, day, () => store);
    assert.equal(session.key, "shk." + course.model.language + "-vocabulary.progress.v2");
    assert.deepEqual(session.update(day), expected.progress);
  }
});
