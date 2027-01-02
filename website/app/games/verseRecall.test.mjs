import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { URL } from "node:url";
import { address, revision, selections } from "./verseSelections.ts";
import { createScriptureLookup } from "../shared/scripture/lookup.ts";
import { amounts, assist, guess, recallLine, remaining, startRecall } from "./verseRecall.ts";

test("guessing in any order finds repeats together, accepts phrases and does not count twice", () => {
  const text = "“Word,” word! The LORD’s well-known name.";
  const initial = startRecall(text, "All");
  assert.equal(initial.hidden.length, 5);
  assert.equal(guess(initial, "wor"), initial);
  const first = guess(initial, "   WELLKNOWN  word   word. ");
  assert.equal(first.found.length, 2);
  assert.equal(guess(first, "Word"), first);
  assert.equal(recallLine(text, first).filter(p => p.kind === "found").length, 3);
  const solved = guess(first, "lord's THE name");
  assert.deepEqual(remaining(solved), []);
  assert.equal(recallLine(text, solved).map(p => p.text).join(""), text);
});

test("blank words stay concealed, with optional lengths and separate reveal credit", () => {
  const text = "One two three.";
  const initial = startRecall(text, "All");
  const blanks = s => recallLine(text, s).filter(p => p.kind === "blank");
  assert.ok(blanks(initial).every(p => !p.text && !p.length));
  const lengths = assist(initial);
  assert.deepEqual(blanks(lengths).map(p => p.length), [3, 3, 5]);
  assert.equal(lengths.given.length, 0);
  const one = assist(lengths);
  assert.equal(one.given.length, 1);
  assert.equal(guess(one, one.given[0]), one);
  const final = assist(guess(one, remaining(one)[0]), true);
  assert.equal(remaining(final).length, 0);
  assert.equal(final.found.length, 1);
  assert.equal(final.given.length, 2);
  assert.equal(recallLine(text, final).map(p => p.text).join(""), text);
});

test("every eligible Key Verse in each English edition restores the exact complete passage", async () => {
  const local = path => readFile(new URL("../../staging-assets/" + path, import.meta.url));
  for (const id of ["kjv", "web", "asv", "bsb", "bbe"]) {
    const manifest = JSON.parse(await local("scripture/" + id + "/" + revision(id) + "/manifest.json"));
    const lookup = createScriptureLookup(manifest, local);
    const passages = selections(id, "Key Verses", "All");
    assert.ok(passages.length > 0);
    for (const entry of passages) {
      const { book, chapter, verse, endVerse } = address(entry.id);
      const prefix = book + "." + chapter + ".";
      const result = await lookup.getRange(prefix + verse, prefix + (endVerse ?? verse));
      assert.ok(result.ok, entry.id);
      const text = result.value.map(r => r.verse.text).join(" ");
      for (const amount of amounts) {
        const initial = startRecall(text, amount);
        assert.ok(initial.hidden.length > 0);
        if (amount === "A few") assert.ok(initial.hidden.length <= 3);
        assert.ok(recallLine(text, initial).some(p => p.kind === "blank"));
        const restored = guess(initial, text);
        assert.deepEqual(remaining(restored), []);
        assert.equal(recallLine(text, restored).map(p => p.text).join(""), text);
      }
    }
  }
});
