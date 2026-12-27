// Run from website/. Normal builds are offline and never read the editorial file.
// See scripts/key-scripture.md for initial, release and exception snapshots.
import { log } from "node:console";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { projectKeys } from "./verse-key-maps.mjs";
import { tokens } from "../app/games/versePuzzle.ts";

const { values } = parseArgs({ options: {
  maps: {type:"string"}, source: {type:"string"}, target: {type:"string"}, tag: {type:"string"},
  assets: {type:"string",default:"staging-assets"}, check: {type:"boolean"},
  "reference-only": {type:"boolean"},
}});
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const json = async path => JSON.parse(await readFile(path,"utf8"));
const output = resolve("app/data");
const keyFile = resolve(output,"key-scripture.v1.json");
const mapFile = resolve(output,"verse-key-addresses.v1.json");
const gameFile = resolve(output,"verse-word-counts.v1.json");
const encoded = value => JSON.stringify(value) + "\n";
async function snapshot() {
  if (!values.source) {
    assert(!values.tag && !values.target, "Provide a fresh source when tagging a snapshot");
    const existing = await json(keyFile);
    assert.equal(sha(JSON.stringify(existing.references)),existing.referencesSha256);
    return existing;
  }
  const source = await json(values.source);
  assert.match(values.target ?? "", /^v\d+\.\d+\.\d+$/);
  if (values.tag) assert.equal(values.tag,values.target,"Use the exact target release tag");
  assert.match(source.as_of, /^\d{4}-\d{2}-\d{2}$/);
  const refs = source.entries.filter(x=>x.active===true).map(x=>{
    const {book,chapter,first_verse:first,last_verse:last} = x;
    assert.match(book,/^[1-4A-Z][A-Z0-9]{2}$/);
    assert([chapter,first,last].every(n=>Number.isSafeInteger(n)&&n>0) && first<=last);
    const id = book+"."+chapter+"."+first+(first===last?"":"-"+last);
    assert.equal(id,x.reference_id,"Review nonstandard Key Scripture reference");
    return id;
  }).sort();
  assert(refs.length && refs.length===new Set(refs).size,"Missing or duplicate selections");
  // Allowlisted fields only. Never export private notes, candidate history or identities.
  return {format:1, target:values.target, releaseTag:values.tag ?? null, sourceDate:source.as_of,
    referencesSha256:sha(JSON.stringify(refs)), references:refs};
}

async function verified(path,pin) {
  const bytes = await readFile(resolve(values.assets,path));
  assert.equal(sha(bytes),pin,path);
  return JSON.parse(bytes);
}

async function countWords() {
  const index = await json(resolve(values.assets,"scripture/index.json"));
  const result = {};
  for (const e of index.editions) {
    const {id}=e;
    const m = await verified("scripture/"+id+"/"+e.revision+"/manifest.json",e.manifestSha256);
    const books = {};
    for (const book of m.bookOrder) {
      books[book] = await Promise.all(m.books[book].chapters.map(async (entry,i) => {
        assert.equal(entry.number,i+1);
        const chapter = await verified(entry.path,entry.sha256);
        assert.deepEqual([chapter.edition,chapter.book,chapter.chapter],[id,book,i+1]);
        // One base-36 digit per verse number. 0 marks missing, merged or over-limit rows.
        const counts = [];
        for (const verse of chapter.verses) {
          if (!/^[1-9]\d*$/.test(verse.label) || verse.covers.length!==1 || !verse.text) continue;
          const words = tokens(verse.text);
          const n = words.length;
          counts[Number(verse.label)-1] = n<=35 && new Set(words.map(w=>w.toLowerCase())).size>1 ? n : 0;
        }
        return Array.from(counts,n=>(n??0).toString(36)).join("");
      }));
    }
    result[id]={revision:e.revision,books};
  }
  return result;
}

const key = await snapshot();
const counts = values["reference-only"] ? await json(gameFile) : await countWords();
for (const ref of key.references) {
  const [book,chapter,span] = ref.split(".");
  const [start,end=start]=span.split("-").map(Number);
  const lengths=counts.kjv.books[book]?.[Number(chapter)-1];
  assert(lengths && start>=1 && end<=lengths.length,"Check KJV reference "+ref);
}
const mapped=values.maps ? await projectKeys(values.maps,values.assets,key) : await json(mapFile);
assert.equal(mapped.referencesSha256,key.referencesSha256,"Regenerate the edition keys with --maps");
for (const [edition,profile] of Object.entries(mapped.editions)) {
  assert.equal(profile.revision,counts[edition]?.revision,"Recheck edition keys with --maps");
}
assert.deepEqual(mapped.editions.kjv.references,key.references);
const files = [[keyFile,key],[gameFile,counts],[mapFile,mapped]];
if (!values.check) await mkdir(output,{recursive:true});
for (const [path,data] of files) {
  if (values.check) assert.equal(sha(await readFile(path,"utf8").then(t=>t.replaceAll("\r",""))),sha(encoded(data)),path);
  else await writeFile(path,encoded(data));
}
log(key.references.length+" active references for "+(key.releaseTag??key.target+" preview")+", "+Object.keys(counts).length+" editions.");
