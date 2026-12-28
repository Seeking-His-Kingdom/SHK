import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import test from "node:test";
import { buildRedLetterChapterIndex, redLetterChapterIndexPath, verifyRedLetterChapterIndex } from "../../scripts/red-letter-chapters.mjs";

function fixture({ webSpan = { marker: "wj", start: 3, end: 9 } } = {}) {
  const revision = "v1-000000000000000000000001";
  const files = new Map();
  const release = { editions: [] };
  function put(path, data) {
    const bytes = Buffer.from(JSON.stringify(data));
    files.set(path, bytes);
    return { path, sha256: createHash("sha256").update(bytes).digest("hex") };
  }

  for (const id of ["web", "kjv"]) {
    const base = `scripture/${id}/${revision}`;
    const books = {};
    for (const book of ["REV", "MAT"]) {
      const chapters = [];
      for (const number of [1, 2]) {
        const text = number === 1 ? "" : "A😀 speech";
        const marked = number === 2 && (id === "web" || book === "MAT");
        const verse = {
          label: "1", covers: ["1"], text,
          ...(text ? {} : { notes: [{ at: 0, marker: "f", usfm: "Source note" }] }),
          ...(marked ? { styles: [id === "web" ? webSpan : { marker: "wj", start: 3, end: 9 }] } : {}),
        };
        chapters.push({ number, readableRecords: text ? 1 : 0,
          ...put(`${base}/${book}/${number}.json`, { edition: id, revision, book, chapter: number, verses: [verse], structure: [] }) });
      }
      books[book] = { chapters };
    }
    const manifest = put(`${base}/manifest.json`, {
      format: 1, edition: id, revision, label: id, bookOrder: ["MAT", "REV"], books,
    });
    release.editions.push({ id, revision, manifestSha256: manifest.sha256, chapterCount: 4 });
  }
  const readAsset = async (path) => {
    assert(files.has(path), "Unexpected file request: " + path);
    return files.get(path);
  };
  return { release, files, readAsset };
}

test("indexes both editions in their own book order and skips unmarked or note-only chapters", async () => {
  const { release, files, readAsset } = fixture();
  const index = await buildRedLetterChapterIndex(release, readAsset);
  assert.equal(index.format, 1);
  assert.deepEqual(index.editions.map(({ id, chapters }) => [id, chapters]), [
    ["kjv", ["MAT.2"]],
    ["web", ["MAT.2", "REV.2"]],
  ]);
  const web = index.editions[1];
  assert.equal(web.revision, release.editions[0].revision);
  assert.equal(web.manifestSha256, release.editions[0].manifestSha256);
  files.set(redLetterChapterIndexPath, Buffer.from(JSON.stringify(index, null, 2) + "\n"));
  assert.deepEqual(await verifyRedLetterChapterIndex(release, readAsset), index);
  web.chapters.reverse();
  files.set(redLetterChapterIndexPath, Buffer.from(JSON.stringify(index, null, 2) + "\n"));
  await assert.rejects(verifyRedLetterChapterIndex(release, readAsset), /index differs/u);
});

test("rejects unpinned bytes and invalid speech spans", async () => {
  const { release, files, readAsset } = fixture();
  const { id, revision } = release.editions[0];
  const chapter = `scripture/${id}/${revision}/MAT/2.json`;
  files.set(chapter, Buffer.from(files.get(chapter).toString("utf8").replace("speech", "spoken")));
  await assert.rejects(buildRedLetterChapterIndex(release, readAsset), /Could not verify web MAT.2: data-mismatch/u);
  release.editions[0].manifestSha256 = "0".repeat(64);
  await assert.rejects(buildRedLetterChapterIndex(release, readAsset), /Changed Scripture manifest for web/u);
  const invalid = fixture({ webSpan: { marker: "wj", start: 2, end: 9 } });
  await assert.rejects(buildRedLetterChapterIndex(invalid.release, invalid.readAsset), /Invalid speech span in web MAT.2.1/u);
});
