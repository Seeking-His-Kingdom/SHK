// Run with the directory of reviewed verse profiles. Only the exceptions and credits ship.
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";
import { loadVerseProfiles } from "./verse-key-maps.mjs";

const root = process.argv[2];
assert(root, "Pass the reviewed verse-maps directory");
const { verifiedProfiles, hebrew, first, wlc } = await loadVerseProfiles(root,
  fileURLToPath(new URL("../staging-assets/", import.meta.url)));
assert.deepEqual(Object.keys(verifiedProfiles).sort(), ["asv", "bbe", "bsb", "grctr", "kjv", "web", "wlc"]);
assert.equal(wlc.counts.unresolved, 0);

const rules = {};
for (const [id, profile] of Object.entries(verifiedProfiles)) {
  const { revision, manifestSha256 } = profile;
  const moves = id === "wlc" ? { ...hebrew.mapped, ...Object.fromEntries(
    Object.entries(wlc.reviewedMappings).map(([key, item]) => [key, item.targets])) }
    : Object.fromEntries(Object.entries(profile.anchorToNative).map(([key, ref]) => [key, [ref]]));
  const gaps = id === "wlc" ? Object.fromEntries(Object.keys(wlc.unavailable).map(key => [key, "missing-verse"]))
    : Object.fromEntries(Object.entries(profile.unavailable).flatMap(([kind, refs]) => refs.map(ref => [ref, kind])));
  rules[id] = { revision, manifestSha256, moves, gaps };
}
assert.equal(hebrew.counts.sameAddressAnchors + Object.keys(rules.wlc.moves).length, wlc.counts.withReadableTargets);
const { nida, step } = wlc.attribution;
const output = {
  format: 1, license: wlc.license, licenseUrl: wlc.licenseUrl,
  changes: "SHK combined reviewed verse mappings into KJV-based exceptions, split readings and gaps for parallel reading.",
  sources: [nida, step].map(({ credit, title, url, license, licenseUrl }) => ({ credit, title, url, license, licenseUrl })),
  rules, sharedHebrew: wlc.sharedNativeRecords,
  context: first.adjacentContext.map(({ edition, anchor, relatedNative }) => ({ edition, anchor, relatedNative })),
};
await writeFile(new URL("../app/data/split-references.v1.json", import.meta.url), JSON.stringify(output) + "\n");
