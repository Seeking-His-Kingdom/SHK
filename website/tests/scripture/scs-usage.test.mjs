import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";
import { buildScsUsage, scsUsagePinName, summarizeScsEntry } from "../../scripts/scs-usage.mjs";

const root = new URL("../../staging-assets/", import.meta.url);
const read = file => readFile(new URL(file, root));
const json = async file => JSON.parse(await read(file));

test("preserves separate tag and verse counts and an example per book", () => {
  const chapters = new Map([["MAT", new Set([5, 7])], ["JHN", new Set([1])]]);
  const verses = [["MAT", 5, "32", 2], ["MAT", 7, "24", 1], ["JHN", 1, "1", 3]];
  assert.deepEqual(summarizeScsEntry({ verses, occurrences: 6 }, chapters), [["MAT", 3, 2, 5, "32"], ["JHN", 3, 1, 1, "1"]]);
  assert.throws(() => summarizeScsEntry({ verses: [...verses, verses[0]], occurrences: 8 }, chapters), /Duplicate SCS verse reference/u);
  assert.throws(() => summarizeScsEntry({ verses, occurrences: 7 }, chapters), /Unexpected SCS occurrence total/u);
});

test("generated usage files rebuild from the current KJV and preserve book-scoped examples", async () => {
  const result = await buildScsUsage(json, read);
  assert.deepEqual(result.pin, await json(scsUsagePinName));
  for (const [path, body] of result.files) assert.equal((await read(path)).toString("utf8"), body);

  const greek = await json(result.languages.greek.path);
  assert.deepEqual(greek.G3056.find(row => row[0] === "JHN"), ["JHN", 42, 36, 1, "1"]);
  assert.equal(greek.G3588.find(row => row[0] === "3JN")[2], 1);
  assert(!Object.hasOwn(greek, "G0033"), "A headword with no usage has no per-book row");
  const hebrew = await json(result.languages.hebrew.path);
  assert.deepEqual(hebrew.H0430.find(row => row[0] === "GEN"), ["GEN", 218, 189, 1, "1"]);
  assert(!Object.hasOwn(hebrew, "H0010"));
});
