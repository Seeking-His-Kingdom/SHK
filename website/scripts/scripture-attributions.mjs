import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import process from "node:process";
import { URL } from "node:url";

const folder = new URL("../staging-assets/", import.meta.url);
const output = new URL("../app/data/scripture-attributions.v1.json", import.meta.url);
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

function sourceLink(label, href) {
  assert.equal(new URL(href).protocol, "https:", "Scripture source links must use HTTPS");
  return { label, href };
}

export async function prepareScriptureAttributions({ write = false } = {}) {
  const release = JSON.parse(await readFile(new URL("scripture/index.json", folder), "utf8"));
  const editions = await Promise.all(release.editions.map(async ({ id, label, revision, bookCount, manifestSha256 }) => {
    assert.match(id, /^[a-z0-9]+$/u);
    assert.match(revision, /^v1-[0-9a-f]{24}$/u);
    const bytes = await readFile(new URL(`scripture/${id}/${revision}/manifest.json`, folder));
    assert.equal(sha256(bytes), manifestSha256, "Wrong Scripture manifest for " + id);
    const manifest = JSON.parse(bytes.toString("utf8"));
    assert.equal(manifest.edition, id);
    assert.equal(manifest.bookOrder.length, bookCount);

    const { source, rights } = manifest.metadata;
    const credits = [...new Set([...source.credits, source.contributor].filter(Boolean))];
    assert(credits.length > 0, id + " has no credits");
    const notices = (id === "kjv" ? [rights.US, rights.GB] : [rights.text, rights.name, rights.notes]).filter(Boolean);
    assert(notices.length > 0, id + " has no rights notice");
    if (id === "kjv") assert.equal(notices.length, 2, "KJV requires both rights notices");

    const links = [sourceLink("eBible.org source and rights notice", source.editionNotice)];
    if (rights.UKPermissions) links.push(sourceLink("Cambridge permissions", rights.UKPermissions));
    if (source.publisherTerms) links.push(sourceLink("Berean Bible terms", source.publisherTerms));
    return { id, label, edition: source.edition ?? null, bookCount, credits, notices, links };
  }));
  const encoded = JSON.stringify(editions, null, 2) + "\n";
  if (write) await writeFile(output, encoded, "utf8");
  else assert.equal(await readFile(output, "utf8"), encoded, "Scripture credits differ from the approved reading manifests");
}

if (import.meta.main) {
  await prepareScriptureAttributions({ write: process.argv.includes("--write") });
}
