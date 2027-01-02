import { vocabularySession } from "../../app/shared/scripture/vocabulary-storage.ts";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";
import { buildExercises, buildPracticeQuestion, buildVocabularyModel, getLinkedBlank } from "../../app/shared/scripture/greek-learning-course.ts";
import { dailyReviewTarget, initialPractice, localVocabularyDay, practiceCourse, practiceReviewIds, practiceSummary,
  readPracticeProgress, recordDailyAnswer, recordStudyAnswer, remainingInRound, settlePracticeDays, startDailyReview,
  startStudyRound } from "../../app/shared/scripture/vocabulary-practice.ts";

const read = async path => JSON.parse(await readFile(new URL("../../staging-assets/scripture/strongs/" + path, import.meta.url), "utf8"));
const [greek, hebrew] = await Promise.all(["greek", "hebrew"].map(async language => {
  const [course, dictionary, usage] = await Promise.all([
    read(language + "-vocabulary/v1/course.json"), read(language + ".v2.json"), read("scs/v1/" + language + ".json"),
  ]);
  return practiceCourse(buildVocabularyModel(course, dictionary, usage));
}));

const date = localVocabularyDay(new Date(2026, 11, 30, 12).getTime());
const when = new Date(2026, 11, 20, 12).getTime();
const roundTrip = (state, course, at = date) => readPracticeProgress(JSON.stringify(state), course, at);

function oldSave(course, learned, unit = 1, batch = 0) {
  return {
    format: 1, courseRevision: course.model.course.revision, unit, batch, completed: [],
    words: Object.fromEntries(learned.map(id => [id, {
      introducedAt: when - 86_400_000, dueAt: when + 86_400_000, lastReviewAt: when, learnedAt: when,
      firstAttempts: 3, correct: 2, interval: 1,
    }])),
  };
}

function completeDaily(course, state, correct = true) {
  let next = state;
  for (const id of state.daily.ids) {
    if (!Object.hasOwn(state.daily.answers, id)) next = recordDailyAnswer(course, next, state.date, state.daily.date, id, correct);
  }
  return next;
}

test("both courses keep study references reachable and only use scorable words in active practice", () => {
  for (const [catalog, count, scope] of [[greek, 46, "newTestament"], [hebrew, 1852, "oldTestament"]]) {
    const progress = initialPractice(catalog, date);
    assert.equal(catalog.references.length, count);
    assert.equal(progress.study.length, 20);
    assert.equal(practiceSummary(catalog, progress, scope).scorable, catalog.model.order.length - count);
    assert(progress.study.every(id => buildExercises(catalog.model, [id]).exercises.length === 1));
    assert.equal(dailyReviewTarget(catalog, progress), 0);
    assert.equal(startDailyReview(catalog, progress, date).daily, null);

    const savedReference = roundTrip(oldSave(catalog, [catalog.references[0]]), catalog);
    const summary = practiceSummary(catalog, savedReference, scope);
    assert.equal(summary.learned, 1);
    assert.equal(summary.scorableLearned, 0);
    assert(summary.coverage > 0);
    assert.equal(summary.scorableCoverage, 0);
    assert.equal(dailyReviewTarget(catalog, savedReference), 0);
    assert.equal(settlePracticeDays(catalog, savedReference, date + 10).changes.missedDays, 0);
  }
});

test("keeps scored choices in familiar pools and rotates format and context by attempt", () => {
  for (const catalog of [greek, hebrew]) {
    const progress = initialPractice(catalog, date);
    const pool = [...progress.study, ...catalog.model.course.units[1].ids.filter(id => catalog.scorable.has(id))];
    for (const id of progress.study) {
      const questions = Array.from({ length: 6 }, (_, attempt) => buildPracticeQuestion(catalog.model, id, pool, attempt, 41 + attempt));
      assert.deepEqual(new Set(questions.map(question => question.kind)), new Set(["choice", "reverse", "context"]));
      for (const question of questions) {
        const options = question.kind === "context" ? question.fallback.optionIds : question.optionIds;
        assert(options.length >= 2);
        assert(options.every(option => pool.includes(option)));
        assert.equal(options.filter(option => option === id).length, 1);
      }
      assert.deepEqual(questions.filter(question => question.kind === "context").map(question => question.sample), [0, 1]);
    }
  }
  assert.equal(buildPracticeQuestion(greek.model, "G3756", ["G3756", "G3361"], 1, 42), null);
});

test("uses a verified single-word link and removes plausible alternatives for its actual rendering", () => {
  const { model } = greek;
  const question = { kind: "context", id: "G2532", sample: 0,
    fallback: { kind: "reverse", id: "G2532", optionIds: ["G1161", "G2532", "G3962"] } };
  const range = { start: 0, end: 3, ids: ["G2532"] };
  assert.deepEqual(getLinkedBlank(model, question, "And he said", [range]),
    { start: 0, end: 3, optionIds: ["G2532", "G3962"] });
  assert.equal(getLinkedBlank(model, question, "And he said", [{ ...range, ids: ["G2532", "G1161"] }]), null);
  assert.equal(getLinkedBlank(model, question, "Why he said", [range]), null);
});

test("a persisted study round scores each word once and uses the latest ten answers", () => {
  const ids = greek.model.order.filter(id => greek.scorable.has(id)).slice(0, 3);
  const catalog = practiceCourse({ ...greek.model, order: ids });
  let progress = initialPractice(catalog, date);
  const practiced = ids[0];
  progress = startStudyRound(catalog, progress, date);
  const serial = progress.round.serial;
  progress = recordStudyAnswer(catalog, progress, date, serial, practiced, false);
  assert.equal(recordStudyAnswer(catalog, progress, date, serial, practiced, true), progress);
  progress = roundTrip(progress, catalog);
  assert.equal(startStudyRound(catalog, progress, date), progress);
  assert.equal(remainingInRound(progress.round), ids[1]);

  while (progress.words[practiced].attempts < 11) {
    progress = startStudyRound(catalog, progress, date);
    for (const id of progress.round.ids) {
      if (Object.hasOwn(progress.round.answers, id)) continue;
      const correct = id === practiced && (progress.words[id]?.attempts ?? 0) >= 2;
      progress = recordStudyAnswer(catalog, progress, date, progress.round.serial, id, correct);
    }
    if (progress.words[practiced].attempts === 10) assert.equal(progress.words[practiced].reviewScore, null);
  }
  assert.equal(progress.words[practiced].reviewScore, 90);
  assert.equal(progress.words[practiced].recent.length, 10);
  assert.equal(progress.words[practiced].recent.filter(Boolean).length, 9);
  assert(!progress.study.includes(practiced));
  assert.deepEqual(progress.changes.learned, [practiced]);
  assert.equal(dailyReviewTarget(catalog, progress), 1);
});

test("legacy backups preserve position and learned status without inventing a ten-answer record", () => {
  for (const catalog of [greek, hebrew]) {
    const [id] = catalog.scorable;
    const legacy = oldSave(catalog, [id], 3, 1);
    const progress = roundTrip(legacy, catalog);
    assert.equal(progress.study[0], catalog.model.course.units[2].ids[10]);
    assert.deepEqual(progress.words[id], { attempts: 3, correct: 2, recent: [], reviewScore: 90,
      lastReviewed: localVocabularyDay(when), reviewMisses: 0 });
    assert.deepEqual(progress.changes.lapsed, []);
    assert.equal(progress.date, date);
    assert.deepEqual(roundTrip(progress, catalog), progress);
    assert.throws(() => roundTrip(legacy, catalog === greek ? hebrew : greek), /progress file/);
    assert.throws(() => roundTrip({ ...progress, study: [id] }, catalog), /valid progress/);
  }
});

test("finishing the last available study word does not refill the pool with learned words", () => {
  const order = [...hebrew.scorable].slice(0, 3);
  const catalog = practiceCourse({ ...hebrew.model, order });
  const finalWord = order[2];
  let progress = roundTrip(oldSave(catalog, order.slice(0, 2)), catalog);
  for (let index = 0; index < 10; index++) {
    progress = startStudyRound(catalog, progress, date);
    assert.deepEqual(progress.round.ids, [finalWord]);
    progress = recordStudyAnswer(catalog, progress, date, progress.round.serial, finalWord, true);
  }
  assert.equal(progress.study.length, 0);
  assert.equal(progress.waiting.length, 0);
  assert.equal(startStudyRound(catalog, progress, date), progress);
  assert.equal(dailyReviewTarget(catalog, progress), 3);
});

test("today's recap preserves individual results across a reload and resets at midnight", () => {
  let progress = startStudyRound(greek, initialPractice(greek, date), date);
  const [first, second] = progress.round.ids;
  progress = recordStudyAnswer(greek, progress, date, progress.round.serial, first, true);
  progress = roundTrip(progress, greek);
  progress = recordStudyAnswer(greek, progress, date, progress.round.serial, second, false);
  assert.deepEqual(progress.changes.studyResults, {
    [first]: { answered: 1, correct: 1 },
    [second]: { answered: 1, correct: 0 },
  });
  assert.equal(progress.changes.studyAnswered, 2);
  assert.equal(progress.changes.studyCorrect, 1);
  assert.equal(roundTrip(progress, greek).changes.studyAnswered, 2);
  assert.deepEqual(roundTrip(progress, greek, date + 1).changes.studyResults, {});
  assert.equal(roundTrip(progress, greek, date + 1).words[first].attempts, 1);
});

test("WP1 saves keep the same pools and pending review when opened with the recap enabled", () => {
  const prior = startDailyReview(hebrew, roundTrip(oldSave(hebrew, [...hebrew.scorable].slice(0, 3)), hebrew), date);
  const saved = recordDailyAnswer(hebrew, prior, date, date, prior.daily.ids[0], true);
  const { checkedIn, studyAnswered, studyCorrect, studyResults, ...oldChanges } = saved.changes;
  assert.deepEqual([checkedIn, studyAnswered, studyCorrect, studyResults], [false, 0, 0, {}]);
  const restored = roundTrip({ ...saved, changes: oldChanges }, hebrew);
  assert.deepEqual(restored, saved);
});

test("a saved 20-word daily set resumes in order and protects unchecked words on completion", () => {
  const learned = [...greek.scorable].slice(0, 25);
  let progress = startDailyReview(greek, roundTrip(oldSave(greek, learned), greek), date);
  assert.equal(progress.daily.ids.length, 20);
  const { ids } = progress.daily;
  progress = recordDailyAnswer(greek, progress, date, date, ids[0], true);
  assert.equal(recordDailyAnswer(greek, progress, date, date, ids[0], false), progress);
  assert.equal(recordDailyAnswer(greek, progress, date, date, ids[2], true), progress);
  progress = roundTrip(progress, greek);
  assert.deepEqual(startDailyReview(greek, progress, date).daily.ids, ids);
  assert.equal(remainingInRound(progress.daily), ids[1]);

  const incomplete = settlePracticeDays(greek, progress, date + 1);
  assert.equal(incomplete.changes.missedDays, 1);
  assert(learned.every(id => incomplete.words[id].reviewScore === 89));
  assert.equal(recordDailyAnswer(greek, incomplete, date + 1, date, ids[1], true), incomplete);

  const done = completeDaily(greek, progress);
  assert.equal(remainingInRound(done.daily), undefined);
  assert.equal(startDailyReview(greek, done, date), done);
  const tomorrow = startDailyReview(greek, done, date + 1);
  assert(tomorrow.daily.ids.slice(0, 5).every(id => !ids.includes(id)));
  assert(learned.every(id => tomorrow.words[id].reviewScore === 90));
  assert.equal(tomorrow.changes.missedDays, 0);
});

test("small rounds protect the pool and only consecutive misses on separate days return a word early", () => {
  const [id] = hebrew.scorable;
  const seed = roundTrip(oldSave(hebrew, [id]), hebrew);
  let progress = completeDaily(hebrew, startDailyReview(hebrew, seed, date), false);
  assert.equal(progress.daily.ids.length, 1);
  assert.equal(progress.words[id].reviewMisses, 1);
  assert.equal(progress.words[id].reviewScore, 90);
  assert.equal(recordDailyAnswer(hebrew, progress, date, date, id, false), progress);

  const recovered = completeDaily(hebrew, startDailyReview(hebrew, progress, date + 1));
  assert.equal(recovered.words[id].reviewMisses, 0);
  assert.deepEqual(practiceReviewIds(hebrew, recovered), [id]);

  progress = completeDaily(hebrew, startDailyReview(hebrew, progress, date + 1), false);
  assert.equal(progress.words[id].reviewScore, null);
  assert.equal(progress.study[0], id);
  assert.deepEqual(progress.changes.returned, [id]);
  assert.deepEqual(progress.changes.lapsed, []);
  assert.equal(roundTrip(progress, hebrew, date + 1).words[id].attempts, 5);
});

test("missed calendar days apply once and send excess relearning ahead of displaced study words", () => {
  const learned = [...hebrew.scorable].slice(0, 25);
  const seed = roundTrip(oldSave(hebrew, learned), hebrew);
  let progress = startStudyRound(hebrew, seed, date);
  const displaced = progress.study[0];
  progress = recordStudyAnswer(hebrew, progress, date, progress.round.serial, displaced, false);

  const afterFour = settlePracticeDays(hebrew, progress, date + 4);
  assert(learned.every(id => afterFour.words[id].reviewScore === 86));
  const afterFive = settlePracticeDays(hebrew, progress, date + 5);
  assert.equal(afterFive.study.length, 20);
  assert.equal(afterFive.waiting.length, 25);
  assert.equal(new Set([...afterFive.study, ...afterFive.waiting]).size, 45);
  assert([...afterFive.study, ...afterFive.waiting.slice(0, 5)].every(id => learned.includes(id)));
  assert.deepEqual(afterFive.words[displaced].recent, []);
  assert.equal(afterFive.words[displaced].attempts, 1);
  assert.equal(afterFive.changes.lapsed.length, 25);
  assert.deepEqual(roundTrip(afterFive, hebrew, date + 5), afterFive);
  assert.equal(settlePracticeDays(hebrew, afterFive, date + 5), afterFive);
  assert.equal(settlePracticeDays(hebrew, progress, date + 40).changes.missedDays, 5);

  const beforeMidnight = new Date(2026, 11, 31, 23, 59);
  const afterMidnight = new Date(2027, 0, 1, 0, 1);
  assert.equal(localVocabularyDay(afterMidnight.getTime()) - localVocabularyDay(beforeMidnight.getTime()), 1);
});

function testStorage() {
  const values = new Map();
  return {
    values, blocked: false, writes: 0,
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) {
      if (this.blocked) throw new Error("quota");
      this.writes++;
      values.set(key, value);
    },
  };
}

for (const course of [greek, hebrew]) {
  test(course.model.language + " records only real review answers and keeps the score independent of the latest ten", () => {
    const [id] = course.scorable;
    let saved = roundTrip(oldSave(course, [id]), course);
    // Existing saves have no review history. Never fill it in from the score.
    assert.equal(roundTrip(saved, course).words[id].reviewRecent, undefined);
    const history = [false, true, true, false, true, true, false, true, true, true, false, true];
    for (const [index, correct] of history.entries()) {
      const today = date + index;
      saved = completeDaily(course, startDailyReview(course, saved, today), correct);
      saved = roundTrip(saved, course, today);
      assert.deepEqual(saved.words[id].reviewRecent, history.slice(0, index + 1).slice(-10));
      assert.deepEqual(saved.words[id].recent, []);
      assert.equal(saved.words[id].reviewScore, 90);
      assert.equal(recordDailyAnswer(course, saved, today, today, id, !correct), saved);
    }
    const later = roundTrip(saved, course, date + history.length + 3);
    assert.equal(later.words[id].reviewScore, 87);
    assert.deepEqual(later.words[id].reviewRecent, history.slice(-10));
    for (const invalid of [null, [0], [true, "false"], Array(11).fill(true)]) {
      const broken = { ...saved, words: { [id]: { ...saved.words[id], reviewRecent: invalid } } };
      assert.throws(() => roundTrip(broken, course), /valid progress/);
    }
  });

  test(course.model.language + " keeps study history separate and starts fresh on re-entry to Review", () => {
    const order = [...course.scorable].slice(0, 3);
    const [id] = order;
    const catalog = practiceCourse({ ...course.model, order });
    let saved = initialPractice(catalog, date);
    for (let cycle = 0; cycle < 2; cycle++) {
      const today = date + cycle * 2;
      for (let i = 0; i < 10; i++) {
        saved = startStudyRound(catalog, saved, today);
        for (const word of saved.round.ids) {
          saved = recordStudyAnswer(catalog, saved, today, saved.serial, word, i !== 0);
        }
        assert.equal(saved.words[id].recent.length, i + 1);
        assert.equal(saved.words[id].reviewScore, i < 9 ? null : 90);
      }
      assert.deepEqual(saved.words[id].reviewRecent, []);
      saved = completeDaily(catalog, startDailyReview(catalog, saved, today), false);
      assert.deepEqual(saved.words[id].reviewRecent, [false]);
      assert.deepEqual(saved.words[id].recent, [false, ...Array(9).fill(true)]);
      saved = completeDaily(catalog, startDailyReview(catalog, saved, today + 1), false);
      assert.deepEqual(new Set(saved.study), new Set(order));
      assert.deepEqual(saved.words[id].recent, []);
      assert.deepEqual(saved.words[id].reviewRecent, [false, false]);
    }
  });

  test(course.model.language + " keeps an unread check-in across midnights without repeating returns or carrying yesterday's recap", () => {
    const ids = [...course.scorable].slice(0, 25);
    const seed = roundTrip(oldSave(course, ids), course);
    seed.words[ids[0]].reviewScore = 100;
    const first = roundTrip(seed, course, date + 5);
    assert.equal(first.changes.lapsed.length, 24);
    assert.equal(first.changes.returned.length, 24);
    const overnight = roundTrip(first, course, date + 6);
    assert.equal(overnight.changes.missedDays, 6);
    assert.deepEqual(overnight.changes.lapsed, first.changes.lapsed);
    assert.deepEqual(overnight.changes.returned, []);
    assert.deepEqual(overnight.study, first.study);
    assert.deepEqual(overnight.waiting, first.waiting);
    assert.equal(overnight.words[ids[0]].reviewScore, 94);

    const last = roundTrip(overnight, course, date + 15);
    assert.deepEqual(last.changes.returned, [ids[0]]);
    const unread = roundTrip(last, course, date + 16);
    assert.deepEqual(unread.changes.returned, []);
    assert.equal(unread.changes.missedDays, 15);
    assert.deepEqual(unread.changes.lapsed, [...first.changes.lapsed, ids[0]]);
    assert.deepEqual(unread.words, settlePracticeDays(course, seed, date + 16).words);
    assert.equal(new Set([...unread.study, ...unread.waiting]).size, 45);
    const seen = { ...unread, changes: { ...unread.changes, checkedIn: true } };
    assert.deepEqual(roundTrip(seen, course, date + 16), seen);
    const next = roundTrip(seen, course, date + 17);
    assert.equal(next.changes.missedDays, 0);
    assert.deepEqual(next.changes.lapsed, []);
  });

  test(course.model.language + " rejects an overnight answer even if it arrives before the clock refresh", () => {
    const [id] = course.scorable;
    const seed = roundTrip(oldSave(course, [id]), course);
    const review = startDailyReview(course, seed, date);
    const expired = recordDailyAnswer(course, review, date + 1, date, id, true);
    assert.deepEqual(expired, settlePracticeDays(course, review, date + 1));
    assert.equal(expired.daily, null);
    assert.equal(expired.words[id].attempts, seed.words[id].attempts);
    const resumed = startDailyReview(course, expired, date + 1);
    assert.equal(recordDailyAnswer(course, resumed, date + 1, date, id, true), resumed);
    assert.equal(recordDailyAnswer(course, resumed, date + 1, date + 1, id, true).daily.answers[id], true);
  });

  test(course.model.language + " saves in-memory answers after quota recovery without rewriting on idle", () => {
    const storage = testStorage();
    const session = vocabularySession(course, date, () => storage);
    session.update(date);
    assert.equal(storage.writes, 0);
    const { round } = session.update(date, current => startStudyRound(course, current, date));
    storage.blocked = true;
    const answer = current => recordStudyAnswer(course, current, date, round.serial, remainingInRound(current.round), true);
    session.update(date, answer);
    assert.match(session.warning, /backup/);
    session.update(date);
    assert.equal(roundTrip(session.progress, course).changes.studyAnswered, 1);
    session.update(date, answer);
    storage.blocked = false;
    const saved = session.update(date);
    assert.equal(saved.changes.studyAnswered, 2);
    assert.equal(session.warning, "");
    for (let i = 0; i < 100; i++) assert.equal(session.update(date), saved);
    assert.equal(storage.writes, 2);
    assert.deepEqual(vocabularySession(course, date, () => storage).progress, saved);
    assert.equal(session.update(date + 1).date, date + 1);
    assert.equal(storage.writes, 3);
  });
}

test("other tabs synchronize until a failed local save would cause a conflict", () => {
  const storage = testStorage();
  const a = vocabularySession(greek, date, () => storage);
  const b = vocabularySession(greek, date, () => storage);
  const saved = a.update(date, current => startStudyRound(greek, current, date));
  assert.deepEqual(b.update(date), saved);
  storage.blocked = true;
  const local = b.update(date, () => initialPractice(greek, date, 100));
  storage.blocked = false;
  const remote = a.update(date, () => initialPractice(greek, date, 200));
  assert.equal(b.update(date), local);
  assert.match(b.warning, /changed elsewhere/);
  assert.deepEqual(JSON.parse(storage.getItem(a.key)), remote);
  b.update(date, () => local, true);
  assert.deepEqual(a.update(date), local);
});

test("migrate legacy saves, keep broken backups intact and allow explicit recovery", () => {
  const store = testStorage();
  const key = "shk.greek-vocabulary.progress.v";
  store.setItem(key + "1", JSON.stringify(oldSave(greek, [greek.model.order[0]])));
  const session = vocabularySession(greek, date, () => store);
  const restored = session.update(date);
  assert.deepEqual(JSON.parse(store.getItem(key + "2")), restored);
  assert.ok(store.getItem(key + "1"));
  store.setItem(key + "2", "invalid");
  const broken = vocabularySession(greek, date, () => store);
  broken.update(date);
  assert.match(broken.warning, /could not be loaded/);
  assert.equal(store.getItem(broken.key), "invalid");
  broken.update(date, () => restored, true);
  assert.equal(broken.warning, "");
  assert.deepEqual(JSON.parse(store.getItem(broken.key)), restored);
});

test("a blocked browser can start a session and later save it without erasing an unknown backup", () => {
  for (const existing of [false, true]) {
    const store = testStorage();
    let denied = true;
    const session = vocabularySession(hebrew, date, () => {
      if (denied) throw new Error("blocked");
      return store;
    });
    const backup = JSON.stringify(initialPractice(hebrew, date, 100));
    if (existing) store.setItem(session.key, backup);
    const work = session.update(date, current => startStudyRound(hebrew, current, date));
    assert.match(session.warning, /backup/);
    denied = false;
    assert.equal(session.update(date), work);
    assert.equal(store.getItem(session.key), existing ? backup : JSON.stringify(work));
    if (existing) assert.match(session.warning, /changed elsewhere/);
    else assert.equal(session.warning, "");
  }
});
