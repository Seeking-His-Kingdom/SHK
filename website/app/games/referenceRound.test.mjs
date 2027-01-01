import chapters from "./nameChapters.json" with { type: "json" };
import test from "node:test";
import assert from "node:assert/strict";
import { canon, distributionQuestions, patternQuestions, peakBooks, placement, profiles, timelineQuestions, typedName } from "./referenceRound.ts";
import { parseCitation } from "../shared/scripture/citation.ts";
import ranking from "../../../tools/most-mentioned/data/names.json" with { type: "json" };

test("the compact KJV index reproduces the ranking including ties and provides a readable first verse per book", () => {
  const rows = profiles.map(({ name, rank, total }) => ({ name, rank, mentions: total }));
  assert.deepEqual(rows, ranking.filter(r => r.rank <= 100));
  assert.equal(profiles.length, 103);
  assert.equal(canon.length, 66);
  for (const { books } of profiles) {
    let previous = -1;
    for (const { index, source, count } of books) {
      assert.ok(Number.isInteger(count) && count > 0);
      assert.ok(index > previous);
      previous = index;
      assert.equal(parseCitation(source, "KJV")?.book, canon[index].name, source);
    }
  }
  for (const [name, first] of Object.entries({ David: "Ruth 4:17", Abraham: "Genesis 17:5", Moses: "Exodus 2:10", Paul: "Acts 13:9" })) {
    assert.equal(profiles.find(p => p.name === name).books[0].source, first);
  }
});

test("each pattern has one answer and every round has four distinct in-pool choices without repeated targets", () => {
  const patterns = profiles.filter(p => p.books.length >= 3).map(p => JSON.stringify(p.books.map(b => [b.index, b.count])));
  assert.equal(new Set(patterns).size, patterns.length);
  for (const limit of [25, 50, 100]) {
    const round = distributionQuestions(limit, 20);
    assert.equal(new Set(round.map(q => q.answer.name)).size, 20);
    for (const { choices, answer } of round) {
      assert.equal(new Set(choices).size, 4);
      assert.equal(choices.length, 4);
      assert.ok(choices.includes(answer.name));
      for (const choice of choices) assert.ok(profiles.some(p => p.name === choice && p.rank <= limit && p.books.length >= 3));
    }
  }
});

test("first appearance rotates books, includes single-book names and scores proximity in both directions", () => {
  for (const limit of [25, 50, 100]) {
    const pool = profiles.filter(p => p.rank <= limit);
    const all = timelineQuestions(limit, pool.length);
    assert.deepEqual(new Set(all.map(q => q.answer)), new Set(pool));
    assert.equal(timelineQuestions(limit, 20).length, 20);
    const starts = timelineQuestions(limit, 5).map(q => q.answer.books[0].index);
    assert.equal(new Set(starts).size, 5);
  }
  const david = profiles[0];
  assert.equal(placement(7, david).points, 3);
  for (const sign of [-1, 1]) {
    for (const [n, points] of [[1, 2], [2, 1], [3, 1], [4, 0]]) {
      const mark = placement(7 + sign * n, david);
      assert.equal(mark.points, points);
      assert.equal(mark.direction, sign > 0 ? "earlier" : "later");
    }
  }
});

test("typed answers allow capitalization and outer spaces but preserve distinct KJV spellings", () => {
  for (const p of profiles) {
    const actual = typedName(" " + p.name.toUpperCase() + " ", 100);
    assert.equal(actual, p.books.length >= 3 ? p.name : undefined);
  }
  assert.equal(typedName("David", 25), "David");
  assert.equal(typedName("Simon", 25), undefined);
  assert.equal(typedName("   ", 25), undefined);
  assert.equal(typedName("Davi", 25), undefined);
});

test("chapter clues exactly reconstruct every book count and its first matching verse", () => {
  const keys = [];
  for (const profile of profiles.filter(p => p.books.length >= 3)) {
    for (const book of profile.books) {
      const key = profile.name + "." + canon[book.index].id;
      keys.push(key);
      const rows = chapters[key];
      let previous = 0;
      let sum = 0;
      for (const [chapter, mentions, first] of rows) {
        assert.ok(chapter > previous && first > 0 && mentions > 0, key);
        previous = chapter;
        sum += mentions;
      }
      assert.equal(sum, book.count, key);
      assert.equal(book.title + " " + rows[0][0] + ":" + rows[0][2], book.source);
    }
  }
  assert.deepEqual(new Set(keys), new Set(Object.keys(chapters)));
});


test("reverse rounds keep three distinct patterns and give each a different peak", () => {
  for (const limit of [25, 50, 100]) {
    const all = patternQuestions(limit, 103);
    assert.equal(all.length, profiles.filter(p => p.rank <= limit && p.books.length >= 3).length);
    assert.equal(new Set(all.map(q => q.answer)).size, all.length);
    for (const { answer, patterns } of all) {
      assert.equal(patterns.length, 3);
      assert.ok(patterns.includes(answer));
      assert.equal(new Set(patterns.map(p => p.books.map(b => b.id).join("."))).size, 3);
      assert.ok(patterns.every(p => p.rank <= limit && p.books.length >= 3));
      const peaks = patterns.flatMap(peakBooks).map(book => book.index);
      assert.equal(new Set(peaks).size, peaks.length);
    }
  }
});

test("most mentions awards ties equally and grades every guess by the nearest peak", () => {
  const all = timelineQuestions(100, 103, "Most mentions");
  assert.equal(new Set(all.map(q => q.answer)).size, profiles.length);
  assert.ok(all.some(q => peakBooks(q.answer).length > 1));
  for (const { answer } of all) {
    const max = Math.max(...answer.books.map(b => b.count));
    for (let i = 0; i < canon.length; i++) {
      const result = placement(i, answer, "Most mentions");
      const d = Math.min(...answer.books.filter(b => b.count === max).map(b => Math.abs(i - b.index)));
      assert.equal(result.target.count, max);
      assert.equal(result.distance, d);
      assert.equal(result.points, [3, 2, 1, 1][d] ?? 0);
    }
  }
});
