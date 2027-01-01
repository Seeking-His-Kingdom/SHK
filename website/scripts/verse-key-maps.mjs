import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";

const sha = bytes=>createHash("sha256").update(bytes).digest("hex");
function expand(id) {
  const [book,chapter,range]=id.split(".");
  const [first,last=first]=range.split("-").map(Number);
  return Array.from({length:last-first+1},(_,i)=>book+"."+chapter+"."+(first+i));
}

// Only contiguous single-chapter selections can be shown as one game hint.
// Never guess a correspondence or silently drop a verse from a passage.
export function mapSelection(id, resolveAnchor, sharedRecords = {}) {
  const targets=[];
  const anchors=expand(id);
  for (const anchor of anchors) {
    const native=resolveAnchor(anchor);
    if (!native?.length) return null;
    for (const address of native) {
      // A shared verse is usable only when this one selection covers every source verse.
      if (sharedRecords[address]?.some(required=>!anchors.includes(required))) return null;
      if (targets.at(-1)!==address) targets.push(address);
    }
  }
  const [book,chapter,start]=targets[0].split(".");
  if (!targets.every((ref,i)=>ref===book+"."+chapter+"."+(Number(start)+i))) return null;
  return targets.length===1 ? targets[0] : targets[0]+"-"+(Number(start)+targets.length-1);
}

// The English and TR profiles group exceptions by reason. WLC keys them by source address.
export function projectReferences(references, profile, hebrew) {
  const unavailable=new Set(hebrew ? Object.keys(profile.unavailable) :
    Object.values(profile.unavailable).flatMap(addresses=>{
      assert(Array.isArray(addresses),"Expected a list of unavailable verse addresses");
      return addresses;
    }));
  const same=hebrew && new Set(hebrew.sameAddress.flatMap(expand));
  if (hebrew) assert(profile.sharedNativeRecords,"Missing WLC shared record boundaries");

  function resolveAnchor(anchor) {
    if (unavailable.has(anchor)) return null;
    if (hebrew) {
      return profile.reviewedMappings[anchor]?.targets ?? hebrew.mapped[anchor] ?? (same.has(anchor)?[anchor]:null);
    }
    if (!profile.books.includes(anchor.split(".")[0])) return null;
    return [profile.anchorToNative[anchor]??anchor];
  }
  const refs=references.map(ref=>mapSelection(ref,resolveAnchor,profile.sharedNativeRecords));
  return [...new Set(refs.filter(Boolean))];
}

export async function loadVerseProfiles(root,assets) {
  const read = file=>readFile(resolve(root,file));
  const index=JSON.parse(await readFile(resolve(assets,"scripture/index.json")));
  const candidateBytes=await read("verse-map-candidate.v1.json");
  const candidate=JSON.parse(candidateBytes);
  const wlc=JSON.parse(await read("wlc-profile.v1.json"));
  const first=JSON.parse(await read("english-and-tr-profile.v1.json"));
  assert.equal(wlc.status,"verified-wlc-profile");
  assert.equal(first.status,"verified-first-group-profile");
  const candidateSha256=sha(candidateBytes);
  for (const p of [first,wlc]) {
    assert.equal(p.scriptureIndexSha256,candidate.scriptureIndexSha256,"Verse map review used a different source index");
    assert.equal(p.candidateSha256,candidateSha256,"Verse map inputs changed");
  }
  const hebrew=candidate.editions.wlc;
  assert(hebrew,"Missing WLC mapping candidate");

  // A curated refresh can change the index's selection pointer without changing the editions.
  const verifiedProfiles={...first.editionProfiles,wlc};
  const editionsById=new Map(index.editions.map(edition=>[edition.id,edition]));
  for (const [id,p] of Object.entries(verifiedProfiles)) {
    const edition=editionsById.get(id);
    assert(edition,"Missing verified Scripture edition "+id);
    assert.equal(edition.revision,p.revision,"Recheck the verse map revision for "+id);
    assert.equal(edition.manifestSha256,p.manifestSha256,"Recheck the verse map manifest for "+id);
  }

  return {index,verifiedProfiles,hebrew,first,wlc};
}

export async function projectKeys(root,assets,snapshot) {
  const {index,verifiedProfiles,hebrew,wlc}=await loadVerseProfiles(root,assets);
  const editions={};
  for (const {id,revision} of index.editions) {
    const p=verifiedProfiles[id];
    // The Septuagint profile is still in review. Never use the candidate on its own.
    if (!p) continue;
    editions[id]={revision,references:projectReferences(snapshot.references,p,id==="wlc"?hebrew:undefined)};
  }
  // The derived reference table is separate from the Bible texts and the SHK selection list.
  const {nida,step}=wlc.attribution;
  return {format:1,referencesSha256:snapshot.referencesSha256,license:wlc.license,licenseUrl:wlc.licenseUrl,
    changes:"SHK adapted verified verse maps to complete, contiguous Key Scripture selections.",
    sources:[nida,step].map(({credit,title,url,license,licenseUrl})=>({credit,title,url,license,licenseUrl})),editions};
}
