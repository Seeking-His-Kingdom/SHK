import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import console from "node:console";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";
import { gunzipSync } from "node:zlib";
import { parseInterlinearVerse } from "../app/shared/scripture/interlinear-alignment.ts";

const [snapshotPath, profilePath] = process.argv.slice(2);
assert(snapshotPath && profilePath, "Pass the accepted WP1 alignment snapshot and English/TR reference profile");
const sourceSha256 = "36e49b37be42f19792ee2d35e0a93c6b62d5f29efc5e1733c4aa55377fae0115";
const profileSha256 = "8961bbfad9b867c4190fa86aedc6581292a245e6b1000421864e590379caf577";
const assets = fileURLToPath(new URL("../staging-assets/", import.meta.url));
const root = "scripture/interlinear/v1/";
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");

async function load(path, pin) {
  const bytes = await readFile(path);
  assert.equal(sha256(bytes), pin, "Source checksum changed: " + path);
  return bytes;
}

async function writeAsset(path, value) {
  const destination = join(assets, path);
  const bytes = Buffer.from(JSON.stringify(value) + "\n");
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, bytes);
  return { path, sha256: sha256(bytes) };
}

const snapshot = JSON.parse(gunzipSync(await load(snapshotPath, sourceSha256)).toString("utf8"));
const profile = JSON.parse((await load(profilePath, profileSha256)).toString("utf8"));
assert.equal(snapshot.parameters.crossWireRevision, "2.9a-2016-02-07");
assert.equal(snapshot.offsetUnit, "utf16");
const revisions = { kjv: snapshot.parameters.readerInputs.kjv, grctr: snapshot.parameters.readerInputs.grctr };
const readManifest = async id => {
  const path = join(assets, "scripture", id, revisions[id], "manifest.json");
  return JSON.parse((await load(path, snapshot.parameters.inputSha256[id])).toString("utf8"));
};
const [kjv, grctr] = await Promise.all([readManifest("kjv"), readManifest("grctr")]);

const editionRules = {};
for (const id of ["web", "bsb", "grctr"]) {
  const edition = profile.editionProfiles[id];
  const moves = Object.fromEntries(Object.entries(edition.anchorToNative).map(([anchor, native]) => [native, anchor]));
  const differences = Object.fromEntries(
    profile.adjacentContext.filter(item => item.edition === id).map(item => [item.nativeReading, item.relatedNative]),
  );
  editionRules[id] = {
    revision: edition.revision,
    moves,
    differences,
    sameAddress: id === "grctr" && edition.counts.anchorsInScope === edition.counts.readableTargets
      && Object.keys(edition.unavailable).length === 0 && Object.keys(moves).length === 0,
  };
}
assert.equal(profile.editionProfiles.kjv.revision, revisions.kjv);
assert.equal(editionRules.grctr.revision, revisions.grctr);
const referenceMap = await writeAsset(root + "reference-map.json", {
  format: 1, kjvRevision: revisions.kjv, sourceProfileSha256: profileSha256, editionRules,
  attribution: {
    nida: profile.attribution.nida.credit,
    nidaSource: profile.attribution.nida.url,
    step: profile.attribution.step.credit,
    stepSource: profile.attribution.step.url,
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    changes: "Selected New Testament relocations and boundary differences, inverted relocations, retained verified TR addresses.",
  },
});

const chapters = {};
const counts = { verified: 0, partial: 0, unresolved: 0, groups: 0, links: 0 };
for (const book of grctr.bookOrder) {
  for (const entry of grctr.books[book].chapters) {
    const { number } = entry;
    const kjvEntry = kjv.books[book].chapters.find(chapter => chapter.number === number);
    assert(kjvEntry, "Missing KJV chapter " + book + "." + number);
    const read = async asset => JSON.parse((await load(join(assets, asset.path), asset.sha256)).toString("utf8"));
    const [english, greek] = await Promise.all([read(kjvEntry), read(entry)]);
    const address = book + "." + number;
    const verses = {};
    for (const verse of greek.verses) {
      const source = snapshot.verses[address + "." + verse.label];
      const corresponding = english.verses.find(item => item.label === verse.label);
      assert(source && corresponding, "Missing alignment input at " + address + "." + verse.label);
      assert.deepEqual(corresponding.covers, [verse.label]);
      assert.deepEqual(verse.covers, [verse.label]);
      const groups = source.groups.map(([start, end, positions]) => [
        [start, end],
        positions.map(([, first, last]) => [first, last]).sort(([left], [right]) => left - right),
      ]);
      const value = parseInterlinearVerse({ state: source.state, groups }, corresponding.text, verse.text);
      assert(value, "Invalid aligned phrase offsets at " + address + "." + verse.label);
      verses[verse.label] = value;
      counts[value.state]++;
      counts.groups += value.groups.length;
      counts.links += value.groups.reduce((total, group) => total + group[1].length, 0);
    }
    chapters[address] = await writeAsset(root + book + "/" + String(number).padStart(3, "0") + ".json", {
      address, verses,
    });
  }
}
assert.equal(Object.keys(chapters).length, 260);
assert.deepEqual(counts, { verified: 1226, partial: 6730, unresolved: 1, groups: 110327, links: 124299 });
assert.equal(Object.keys(snapshot.verses).length, counts.verified + counts.partial + counts.unresolved);
const index = await writeAsset(root + "index.json", {
  format: 1, offsetUnit: "utf16", revisions, sourceSha256, referenceMap, chapters, counts,
});
await writeAsset("interlinear.json", { ...index, books: grctr.bookOrder, referenceMap });
console.log("Exported", Object.keys(chapters).length, "Interlinear chapters", counts, index.sha256);
