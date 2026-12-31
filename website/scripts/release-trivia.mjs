import assert from "node:assert/strict";
import { createHash } from "node:crypto";

// The disclosed exception covers these two specific sets in v0.3.0.
// It never changes an individual question's review status.
const bank = "5510f1ed31a6b58dbb22f9e1b53cdfc0a262a3aa10cfa4ce8745ae93ef5b07f0";
const digest = bytes => createHash("sha256").update(bytes).digest("hex");

export function hasTriviaException(version, source) {
  return version === "v0.3.0" && source === bank;
}

export function checkReleaseTrivia(snapshot, supplement) {
  const { metadata, ai, templates } = snapshot;
  assert(hasTriviaException(metadata.targetVersion, metadata.sources.trivia.sha256), "Unexpected Trivia bank");
  assert.equal(digest(JSON.stringify(ai)), "12a2d7a3ec0234723c77e6abbe08d887cbaf08722b30526744dacfe2e265ed91");
  assert.equal(digest(supplement), "6061aa99461be68808a22d983058f53b1304a3f0f499348030a97e995aafab91");
  const { baseSha256, questions } = JSON.parse(supplement);
  assert.equal(baseSha256, bank);
  assert.deepEqual([templates.length, ai.length, questions.length], [10, 200, 240]);
  assert.equal(new Set([...templates, ...ai, ...questions].map(row => row.id)).size, 450);
}
