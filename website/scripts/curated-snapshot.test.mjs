import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { URL } from "node:url";
import keys from "../app/data/key-scripture.v1.json" with { type: "json" };
import maps from "../app/data/verse-key-addresses.v1.json" with { type: "json" };
import index from "../staging-assets/scripture/index.json" with { type: "json" };
import pin from "../staging-assets/kjv.json" with { type: "json" };

const bytes = readFileSync(new URL("../staging-assets/" + index.selections.path, import.meta.url));
const { metadata, references, referenceIds, versesByDate } = JSON.parse(bytes);
const digest = data => createHash("sha256").update(data).digest("hex");

test("the Daily calendar and game pools use the same published Key Scripture snapshot", () => {
  assert.equal(digest(bytes), index.selections.sha256);
  assert.equal(digest(bytes), pin.selectionsSha256);
  assert.equal(metadata.targetVersion, keys.target);
  assert.equal(metadata.releaseTag, keys.releaseTag);
  assert.equal(references.length, referenceIds.length);
  assert.deepEqual([...referenceIds].sort(), keys.references);
  assert.equal(digest(JSON.stringify(keys.references)), keys.referencesSha256);
  assert.equal(maps.referencesSha256, keys.referencesSha256);
  assert.deepEqual(maps.editions.kjv.references, keys.references);
});

test("the Daily pilot has an active single verse for every day from December 22 through April 6", () => {
  const catalog = new Map(referenceIds.map((id, i) => [id, references[i]]));
  for (let day = Date.UTC(2026, 11, 22); day <= Date.UTC(2027, 3, 6); day += 86400000) {
    const date = new Date(day).toISOString().slice(5, 10);
    const entry = versesByDate[date];
    assert.ok(entry, date);
    assert.ok(catalog.has(entry.id), date);
    assert.equal(entry.id.split(".").slice(1).join("."), date.split("-").map(Number).join("."), date);
    assert.deepEqual(entry, { id: entry.id, reference: catalog.get(entry.id) });
  }
});
