import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";
import { buildGreekVocabulary, greekAlphabetPath, greekVocabularyPath, serializeGreekVocabulary,
  validateGreekAlphabet } from "../../scripts/greek-vocabulary.mjs";

const read = path => readFile(new URL("../../staging-assets/" + path, import.meta.url));
const json = async path => JSON.parse(await read(path));

test("regenerates the full course in frequency order with a stable Words of Jesus boundary", async () => {
  const course = await buildGreekVocabulary(json, read);
  assert((await read(greekVocabularyPath)).toString("utf8") === serializeGreekVocabulary(course));
  assert.deepEqual(course.totals, {
    wordsOfJesus: { entries: 2043, occurrences: 28589 },
    newTestament: { entries: 5473, occurrences: 122112 },
  });
  assert.equal(course.units.length, 275);
  assert.deepEqual(course.units[102], { number: 103, stage: "words-of-jesus", ids: ["G5596", "G5609", "G5611"] });
  assert.equal(course.units[103].stage, "remaining-new-testament");
  assert.equal(course.units[103].ids[0], "G1535");
  assert.equal(course.units.at(-1).ids.length, 10);
  const byId = new Map(course.items.map(item => [item.id, item]));
  const ids = course.units.flatMap(unit => unit.ids);
  assert.deepEqual(ids, [...byId.keys()]);
  for (const stage of ["words-of-jesus", "remaining-new-testament"]) {
    const stageIds = course.units.filter(unit => unit.stage === stage).flatMap(unit => unit.ids);
    const field = stage === "words-of-jesus" ? "wordsOfJesusOccurrences" : "newTestamentOccurrences";
    assert.deepEqual(stageIds, [...stageIds].sort((a, b) => byId.get(b)[field] - byId.get(a)[field] || a.localeCompare(b, "en")));
  }
  assert.deepEqual(byId.get("G2532").renderings[0], ["and", 1775]);
});

test("distinguishes observed renderings from options and verifies a blank against its pinned KJV words", async () => {
  const course = await json(greekVocabularyPath);
  const byId = new Map(course.items.map(item => [item.id, item]));
  const father = byId.get("G3962");
  assert.deepEqual(father.renderings.at(-1), ["of", 11]);
  assert(father.choiceCandidates.includes("father") && !father.choiceCandidates.includes("of"));
  assert(course.sharedRenderings.not.includes("G3756") && course.sharedRenderings.not.includes("G3361"));

  const hope = byId.get("G1680");
  assert.equal(hope.wordsOfJesusOccurrences, 0);
  const [{ reference, start, end, distractors }] = hope.contextBlanks;
  const [book, chapter, verse] = reference.split(".");
  const chapterFile = await json(`scripture/kjv/${course.readingRevision}/${book}/${chapter.padStart(3, "0")}.json`);
  const text = chapterFile.verses.find(row => row.label === verse).text;
  assert.equal(text.slice(start, end), "hope");
  const links = await json(course.sources.wordLinks.path);
  const shard = await json(links.chapters[book + "." + chapter].path);
  assert(shard.verses[verse].some(link => link.start === start && link.end === end && link.ids.join() === "G1680"));
  assert(distractors.every(id => byId.has(id) && !byId.get(id).renderings.some(([phrase]) => phrase === "hope")));
});

test("reuses book usage and part-of-speech labels for filters across both stages", async () => {
  const course = await json(greekVocabularyPath);
  const usage = await json(course.sources.greekUsage.path);
  const dictionary = await json(course.sources.dictionary.path);
  const matthewNouns = course.items.filter(({ id }) => usage[id]?.some(([book]) => book === "MAT")
    && dictionary.partsOfSpeech[id]?.includes("Noun"));
  assert(matthewNouns.some(({ id, wordsOfJesusOccurrences }) => id === "G3962" && wordsOfJesusOccurrences > 0));
  assert(matthewNouns.some(({ id, wordsOfJesusOccurrences }) => id === "G4091" && wordsOfJesusOccurrences === 0));
});

test("detects a changed dictionary pin or invalid alphabet guide", async () => {
  await assert.rejects(buildGreekVocabulary(json, async path => {
    const bytes = await read(path);
    return path.endsWith("/greek.v2.json") ? bytes.subarray(1) : bytes;
  }), /Changed Greek vocabulary source/u);
  const alphabet = validateGreekAlphabet(await json(greekAlphabetPath));
  assert.equal(alphabet.letters.length, 24);
  assert.deepEqual(alphabet.letters.find(letter => letter.name === "Sigma").alternateLowercase, ["ς"]);
  const chi = alphabet.letters.find(letter => letter.name === "Chi");
  assert.deepEqual([chi.uppercase, chi.lowercase, chi.transliteration], ["Χ", "χ", "ch"]);
  delete chi.sound;
  assert.throws(() => validateGreekAlphabet(alphabet), /Missing sound/u);
});
