import assert from "node:assert/strict";
import { createHash } from "node:crypto";

// The disclosed v0.3.0 bank is carried forward unchanged for the v0.3.1 Scripture refresh.
// It never changes an individual question's review status.
const bank = "5510f1ed31a6b58dbb22f9e1b53cdfc0a262a3aa10cfa4ce8745ae93ef5b07f0";
const digest = bytes => createHash("sha256").update(bytes).digest("hex");

export function usesPinnedTrivia(version) {
  return version === "v0.3.0" || version === "v0.3.1";
}

export function hasTriviaException(version, source) {
  return usesPinnedTrivia(version) && source === bank;
}

export function checkReleaseTrivia(snapshot, supplement) {
  const { metadata, ai, templates } = snapshot;
  assert(hasTriviaException(metadata.targetVersion, metadata.sources.trivia.sha256), "Unexpected Trivia bank");
  assert.equal(digest(JSON.stringify(templates)), "3d0e7cd7c17f618b36d376b239a44a8cc14bafea316371ec5e1cfa237f69d40a");
  assert.equal(digest(JSON.stringify(ai)), "12a2d7a3ec0234723c77e6abbe08d887cbaf08722b30526744dacfe2e265ed91");
  assert.equal(digest(supplement), "6061aa99461be68808a22d983058f53b1304a3f0f499348030a97e995aafab91");
  const { baseSha256, questions } = JSON.parse(supplement);
  assert.equal(baseSha256, bank);
  assert.deepEqual([templates.length, ai.length, questions.length], [10, 200, 240]);
  assert.equal(new Set([...templates, ...ai, ...questions].map(row => row.id)).size, 450);
}
