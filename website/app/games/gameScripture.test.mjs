import assert from "node:assert/strict";
import test from "node:test";
import { parseCitation, prepareReading } from "../shared/scripture/citation.ts";
import { templateQuestions } from "./triviaTemplates.ts";
import { aiQuestions } from "./triviaAI.ts";

test("every current Trivia citation parses in the source edition", () => {
  for (const { source, edition } of [...templateQuestions, ...aiQuestions]) {
    assert.ok(parseCitation(source, edition), source);
  }
  assert.deepEqual(parseCitation("Psalm 23:1", "KJV"), {book:"Psalms", chapter:23, first:1, last:1});
  assert.deepEqual(parseCitation("1 Samuel 26:7–12", "KJV"), {book:"1 Samuel", chapter:26, first:7, last:12});
});

test("unsupported editions and ambiguous or reversed ranges never fall back to KJV", () => {
  assert.equal(parseCitation("Proverbs 3:5", "WEB"), null);
  for (const source of ["John 0:4", "John 1:2–1", "John 1:2–2:4", "Mark 1:1, 3", "John 1:1; 2:3"]) {
    assert.equal(parseCitation(source, "KJV"), null);
  }
});

const verses = ["A", "¶ B", "C", "D"].map((text, i) => ({ label: String(i + 1), text }));
test("passage contains exactly the cited verses and the chapter marks the same range", () => {
  const { passage, chapter } = prepareReading(parseCitation("John 3:2–3", "KJV"), verses);
  assert.deepEqual(passage.map(v => v.text), ["¶ B", "C"]);
  assert.deepEqual(chapter.map(v => v.cited), [false, true, true, false]);
  assert.deepEqual(chapter.map(v => v.text), verses.map(v => v.text));
  assert.equal(prepareReading(parseCitation("John 3:3", "KJV"), verses).passage.length, 1);
});

test("no partial readings when the cited verses are missing, empty or duplicated", () => {
  const citation = parseCitation("John 3:2-4", "KJV");
  for (const broken of [verses.slice(0,3), [verses[1],verses[1],verses[3]],
    [...verses.slice(0,3), {label:"4", text:" "} ]]) {
    assert.throws(() => prepareReading(citation, broken), /Incomplete/);
  }
});

test("chapter citations show all verses without marking an arbitrary selection", () => {
  const chapter = parseCitation("Psalm 23", "KJV");
  assert.deepEqual(chapter, { book: "Psalms", chapter: 23 });
  assert.deepEqual(parseCitation("2 Kings 6", "KJV"), { book: "2 Kings", chapter: 6 });
  const reading = prepareReading(chapter, verses);
  assert.deepEqual(reading.passage, reading.chapter);
  assert.deepEqual(reading.passage.map(v => v.text), verses.map(v => v.text));
  assert.ok(!reading.chapter.some(v => v.cited));
  assert.throws(() => prepareReading(chapter, []), /Empty/);
  assert.equal(parseCitation("John 0", "KJV"), null);
  assert.equal(parseCitation("John 3", "WEB"), null);
});
