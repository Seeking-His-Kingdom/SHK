import assert from "node:assert/strict";
import test from "node:test";
import { adjacentSpeechChapter, speechExcerpts, verifiedSpeechChapters } from "../../app/shared/scripture/words-of-jesus.ts";

const pin = { id: "web", revision: "pinned", manifestSha256: "digest" };
const catalog = {
  bookOrder: ["MAT", "MRK"],
  books: { MAT: { chapters: [{ number: 27 }, { number: 28 }] }, MRK: { chapters: [{ number: 1 }] } },
};

test("the speech index skips an unmarked chapter and preserves the book boundary", () => {
  const index = { format: 1, editions: [{ ...pin, chapters: ["MAT.28", "MRK.1"] }] };
  const chapters = verifiedSpeechChapters(index, pin, catalog);
  assert.deepEqual(adjacentSpeechChapter(chapters, catalog.bookOrder, { book: "MAT", chapter: "27" }, 1), { book: "MAT", chapter: "28" });
  assert.deepEqual(adjacentSpeechChapter(chapters, catalog.bookOrder, { book: "MRK", chapter: "1" }, -1), { book: "MAT", chapter: "28" });
  assert.throws(() => verifiedSpeechChapters(index, { ...pin, revision: "changed" }, catalog), /Stale speech chapter index/u);
  index.editions[0].chapters.reverse();
  assert.throws(() => verifiedSpeechChapters(index, pin, catalog), /Invalid speech chapter order/u);
});

test("word excerpts omit narration and keep separated marked spans", () => {
  const text = "Narrator. First. intervening narration. Second.";
  const mark = (part) => ({ marker: "wj", start: text.indexOf(part), end: text.indexOf(part) + part.length });
  assert.deepEqual(speechExcerpts({ text, styles: [mark("Second."), mark("First.")] }), ["First.", "Second."]);
  assert.deepEqual(speechExcerpts({ text: "", notes: [{ marker: "f" }] }), []);
});
