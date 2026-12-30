import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";
import { interlinearWordsForGroup, parseInterlinearWords } from "../../app/shared/scripture/interlinear-alignment.ts";

const readAsset = async path => JSON.parse(await readFile(new URL(`../../staging-assets/${path}`, import.meta.url), "utf8"));

test("uses each Greek TR token’s own Strong’s number for an aligned English phrase", async () => {
  const [studyIndex, interlinearIndex] = await Promise.all([
    readAsset("scripture/strongs/greek-study/v1/index.json"),
    readAsset("scripture/interlinear/v1/index.json"),
  ]);
  const [chapter, alignment] = await Promise.all([
    readAsset(studyIndex.editions.grctr.chapters["JHN.1"].path),
    readAsset(interlinearIndex.chapters["JHN.1"].path),
  ]);
  const row = chapter.verses["1"];
  const words = parseInterlinearWords(row, row.text);
  assert(words);
  const groups = alignment.verses["1"].groups;
  const [was, theWord] = groups.slice(1, 3);
  assert.deepEqual(interlinearWordsForGroup(was[1], words).map(word => word.id), ["G1510"]);
  assert.deepEqual(interlinearWordsForGroup(theWord[1], words).map(word => word.id), ["G3588", "G3056"]);
});

test("does not guess a Strong’s link for a partial token or mismatched Greek reading", () => {
  const row = { text: "λόγος", words: [[0, 5, "G3056", null, null]] };
  assert.equal(parseInterlinearWords(row, "λόγον"), null);
  assert.equal(parseInterlinearWords({ ...row, words: [[0, 5, "H0430", null, null]] }, row.text), null);
  const words = parseInterlinearWords(row, row.text);
  assert(words);
  assert.deepEqual(interlinearWordsForGroup([[0, 4], [1, 5]], words), []);
});
