import assert from "node:assert/strict";
import console from "node:console";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL, URL } from "node:url";
import { createScriptureLookup } from "../app/shared/scripture/lookup.ts";
import { redLetterChapterIndexPath } from "./red-letter-chapters.mjs";

const directory = "scripture/strongs/greek-vocabulary/v1/";
export const greekVocabularyPath = directory + "course.json";
export const greekAlphabetPath = directory + "alphabet.json";
export const unitSize = 20;
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const byText = (a, b) => a < b ? -1 : a > b ? 1 : 0;
export const byFrequency = ([a, countA], [b, countB]) => countB - countA || byText(a, b);
export const total = (counts) => [...counts.values()].reduce((sum, count) => sum + count, 0);

// These comparisons need extra care even when their most common English phrases differ.
const reviewedOverlaps = [
  ["G2532", "G1161"], ["G3756", "G3361"], ["G1722", "G1519", "G1909"],
  ["G3739", "G3754"], ["G1519", "G3754", "G1063"], ["G1161", "G3361"], ["G5213", "G4675"],
];

// The phrase identifies one source span. Distractors were reviewed in that verse.
const contextExamples = {
  "MAT.5.3": { id: "G3754", phrase: "for", distractors: ["G0740", "G2064", "G2192"] },
  "MAT.5.16": { id: "G0444", phrase: "men", distractors: ["G0932", "G2532", "G2192"] },
  "MAT.5.18": { id: "G2532", phrase: "and", distractors: ["G3962", "G2192", "G3004"] },
  "MAT.5.22": { id: "G3004", phrase: "say", distractors: ["G3962", "G2064", "G0846"] },
  "MAT.6.9": { id: "G3962", phrase: "father", distractors: ["G1722", "G2064", "G2192"] },
  "MAT.10.34": { id: "G2064", phrase: "i am come", distractors: ["G3962", "G3004", "G2192"] },
  "JHN.8.9": { id: "G4893", phrase: "conscience", distractors: ["G3962", "G3004", "G2064"] },
  "ACT.2.26": { id: "G1680", phrase: "hope", distractors: ["G1722", "G3004", "G2192"] },
};

export function validateGreekAlphabet(guide) {
  assert.equal(guide.format, 1);
  assert.equal(guide.language, "greek");
  assert(guide.pronunciation?.convention?.trim() && guide.pronunciation.source?.url,
    "Missing alphabet pronunciation convention or reference");
  assert(Array.isArray(guide.letters), "Missing Greek letters");
  assert.equal(guide.letters.map(letter => letter.uppercase).join(""), "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ");
  assert.equal(guide.letters.map(letter => letter.lowercase).join(""), "αβγδεζηθικλμνξοπρστυφχψω");
  for (const letter of guide.letters) {
    for (const field of ["name", "transliteration", "sound"]) {
      assert(typeof letter[field] === "string" && letter[field].trim(), `Missing ${field} for ${letter.uppercase}`);
    }
    assert.deepEqual(letter.alternateLowercase ?? [], letter.uppercase === "Σ" ? ["ς"] : []);
  }
  return guide;
}

function normalizeRendering(text) {
  return text.normalize("NFC").toLowerCase().replace(/[’‘]/gu, "'")
    .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "").replace(/\s+/gu, " ");
}

function insideSpeech(link, speech) {
  return speech.some(({ start, end }) => start <= link.start && link.end <= end);
}

function speechSpans(verse) {
  const speech = (verse.styles ?? []).filter(({ marker }) => marker === "wj");
  const splitsSurrogate = offset => /[\uD800-\uDBFF]/u.test(verse.text.charAt(offset - 1))
    && /[\uDC00-\uDFFF]/u.test(verse.text.charAt(offset));
  for (const { start, end } of speech) {
    assert(start < end && !splitsSurrogate(start) && !splitsSurrogate(end) && verse.text.slice(start, end).trim(),
      "Invalid Greek vocabulary speech span at verse " + verse.label);
  }
  return speech;
}

function addRendering(counts, phrase) {
  if (phrase) counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
}

export function recordVerse(entries, book, chapter, verse, links, speech) {
  const seen = new Set();
  for (const link of links) {
    assert.equal(new Set(link.ids).size, link.ids.length, "Duplicate ID on a KJV word link");
    const phrase = normalizeRendering(verse.text.slice(link.start, link.end));
    const isSpeech = insideSpeech(link, speech);
    for (const id of link.ids) {
      const entry = entries.get(id);
      assert(entry, "KJV link absent from usage index: " + id);
      const row = entry.books.get(book) ?? [book, 0, 0, chapter, verse.label];
      row[1]++;
      if (!seen.has(id)) row[2]++;
      seen.add(id);
      entry.books.set(book, row);
      addRendering(entry.testamentRenderings, phrase);
      if (isSpeech) {
        entry.wordsOfJesus++;
        addRendering(entry.speechRenderings, phrase);
      }
    }
  }
}

export function recordContext(entries, reference, verse, links, example) {
  const { id, phrase, distractors } = example;
  const matches = links.filter(link => link.ids.length === 1 && link.ids[0] === id
    && normalizeRendering(verse.text.slice(link.start, link.end)) === phrase);
  assert.equal(matches.length, 1, "Context example needs one verified word link: " + reference);
  assert(entries.get(id) && distractors.length >= 2 && new Set([id, ...distractors]).size === distractors.length + 1
    && distractors.every(other => entries.has(other)), "Invalid context choices: " + reference);
  const [{ start, end }] = matches;
  entries.get(id).contextBlanks.push({ reference, start, end, distractors });
}

export function studyChoices(renderings, kjvDefinition = "") {
  const sourcePhrases = new Set(kjvDefinition.replace(/^:--/u, "").replace(/\.$/u, "").split(",")
    .map(phrase => phrase.trim()).filter(phrase => /^[\p{L}]+(?:[ '-][\p{L}]+)*$/u.test(phrase))
    .map(normalizeRendering));
  return renderings.map(([phrase]) => phrase).filter(phrase => sourcePhrases.has(phrase));
}

export function buildUnits(stage, ranked, firstNumber) {
  const units = [];
  for (let start = 0; start < ranked.length; start += unitSize) {
    units.push({ number: firstNumber + units.length, stage,
      ids: ranked.slice(start, start + unitSize).map(([id]) => id) });
  }
  return units;
}

export async function buildGreekVocabulary(readPin, readAsset) {
  async function source(path, expected) {
    const bytes = await readAsset(path);
    const sha = sha256(bytes);
    if (expected !== undefined) assert.equal(sha, expected, "Changed Greek vocabulary source: " + path);
    return { pin: { path, sha256: sha }, data: JSON.parse(bytes) };
  }

  const [kjv, greek, wordLinks, usage] = await Promise.all([
    readPin("kjv.json"), readPin("strongs-greek.json"), readPin("kjv-greek-strongs.json"), readPin("scs-usage.json"),
  ]);
  const [reading, dictionary, links, usageIndex, redLetter] = await Promise.all([
    source(`scripture/kjv/${kjv.revision}/manifest.json`, kjv.manifestSha256), source(greek.path, greek.sha256),
    source(wordLinks.path, wordLinks.sha256), source(usage.path, usage.sha256), source(redLetterChapterIndexPath),
  ]);
  const usageData = await source(usageIndex.data.languages.greek.path, usageIndex.data.languages.greek.sha256);
  const red = redLetter.data.editions.find(edition => edition.id === "kjv");
  assert.equal(reading.data.edition, "kjv");
  assert.equal(reading.data.revision, kjv.revision);
  assert.equal(links.data.edition, "kjv");
  assert.equal(links.data.revision, kjv.revision);
  assert.equal(links.data.readingManifestSha256, reading.pin.sha256);
  assert.equal(usageIndex.data.readingRevision, kjv.revision);
  assert.equal(usageIndex.data.revision, usage.revision);
  assert.deepEqual(usageIndex.data.sources.reading, reading.pin);
  assert.deepEqual(usageIndex.data.sources.dictionaries.greek, dictionary.pin);
  assert.deepEqual(usageIndex.data.sources.wordLinks.greek, links.pin);
  assert.equal(red.revision, kjv.revision);
  assert.equal(red.manifestSha256, reading.pin.sha256);

  const entries = new Map();
  for (const id of Object.keys(usageData.data)) {
    assert(/^G\d{4}$/u.test(id) && dictionary.data.entries[id]?.lemma_unicode?.trim(), "Missing Greek headword: " + id);
    entries.set(id, { books: new Map(), wordsOfJesus: 0, testamentRenderings: new Map(),
      speechRenderings: new Map(), contextBlanks: [] });
  }
  const allBooks = reading.data.bookOrder;
  assert(allBooks.includes("MAT"), "New Testament boundary missing");
  const chapters = allBooks.slice(allBooks.indexOf("MAT")).flatMap(book => reading.data.books[book].chapters
    .map(({ number }) => ({ book, number, address: book + "." + number })));
  assert.deepEqual(new Set(chapters.map(chapter => chapter.address)), new Set(Object.keys(links.data.chapters)));
  const lookup = createScriptureLookup(reading.data, readAsset, links.data.chapters);
  const marked = [];
  const verifiedContexts = new Set();
  for (const { book, number, address } of chapters) {
    const [chapter, annotations] = await Promise.all([lookup.getChapter(address), lookup.getStrongs(address)]);
    assert(chapter.ok && annotations.ok, "Invalid KJV reading or word links for " + address);
    let hasSpeech = false;
    for (const verse of chapter.value.verses) {
      const speech = speechSpans(verse);
      if (speech.length) hasSpeech = true;
      const spans = annotations.value.verses[verse.label] ?? [];
      const reference = address + "." + verse.label;
      recordVerse(entries, book, number, verse, spans, speech);
      if (Object.hasOwn(contextExamples, reference)) {
        recordContext(entries, reference, verse, spans, contextExamples[reference]);
        verifiedContexts.add(reference);
      }
    }
    if (hasSpeech) marked.push(address);
  }
  assert.deepEqual(marked, red.chapters);
  assert.deepEqual(verifiedContexts, new Set(Object.keys(contextExamples)));

  const rankedSpeech = [], rankedRemaining = [];
  const weights = new Map();
  const renderingOwners = new Map();
  for (const [id, entry] of entries) {
    const books = [...entry.books.values()];
    assert.deepEqual(books, usageData.data[id], "Greek vocabulary usage disagrees with SCS for " + id);
    const occurrences = books.reduce((sum, row) => sum + row[1], 0);
    assert(entry.wordsOfJesus <= occurrences, "Speech count exceeds New Testament usage for " + id);
    weights.set(id, occurrences);
    if (entry.wordsOfJesus) rankedSpeech.push([id, entry.wordsOfJesus]);
    else rankedRemaining.push([id, occurrences]);
    for (const phrase of entry.testamentRenderings.keys()) {
      const owners = renderingOwners.get(phrase) ?? [];
      owners.push(id);
      renderingOwners.set(phrase, owners);
    }
  }
  rankedSpeech.sort(byFrequency);
  rankedRemaining.sort(byFrequency);
  const speechUnits = buildUnits("words-of-jesus", rankedSpeech, 1);
  const remainingUnits = buildUnits("remaining-new-testament", rankedRemaining, speechUnits.length + 1);
  const units = [...speechUnits, ...remainingUnits];
  const orderedIds = units.flatMap(unit => unit.ids);
  assert.equal(new Set(orderedIds).size, entries.size);
  assert.equal(orderedIds.length, entries.size);
  assert.equal(total(weights), usageIndex.data.languages.greek.taggedOccurrences);
  assert.equal(entries.size, usageIndex.data.languages.greek.linkedEntries);

  const usedRenderings = new Set();
  const items = orderedIds.map(id => {
    const entry = entries.get(id);
    const renderings = [...(entry.wordsOfJesus ? entry.speechRenderings : entry.testamentRenderings)]
      .sort(byFrequency).slice(0, 4);
    for (const [phrase] of renderings) usedRenderings.add(phrase);
    return { id, newTestamentOccurrences: weights.get(id), wordsOfJesusOccurrences: entry.wordsOfJesus,
      renderings, choiceCandidates: studyChoices(renderings, dictionary.data.entries[id].kjv_def),
      ...(entry.contextBlanks.length ? { contextBlanks: entry.contextBlanks } : {}) };
  });
  for (const [reference, { id, phrase, distractors }] of Object.entries(contextExamples)) {
    assert(!distractors.some(other => renderingOwners.get(phrase)?.includes(other)
      || reviewedOverlaps.some(group => group.includes(id) && group.includes(other))),
    "Ambiguous Greek vocabulary context choices: " + reference);
  }
  const sharedRenderings = Object.fromEntries([...usedRenderings].sort(byText).flatMap(phrase => {
    const owners = renderingOwners.get(phrase);
    return owners.length > 1 ? [[phrase, owners.sort(byText)]] : [];
  }));
  const payload = {
    format: 1,
    edition: "kjv",
    readingRevision: kjv.revision,
    sources: { reading: reading.pin, redLetter: redLetter.pin, wordLinks: links.pin,
      dictionary: dictionary.pin, usageIndex: usageIndex.pin, greekUsage: usageData.pin },
    unitSize,
    renderingScope: { "words-of-jesus": "words-of-jesus", "remaining-new-testament": "new-testament" },
    totals: {
      wordsOfJesus: { entries: rankedSpeech.length, occurrences: rankedSpeech.reduce((sum, row) => sum + row[1], 0) },
      newTestament: { entries: entries.size, occurrences: total(weights) },
    },
    exerciseEvidence: { entriesWithChoiceCandidates: items.filter(item => item.choiceCandidates.length).length,
      entriesWithContextBlanks: items.filter(item => item.contextBlanks).length, reviewedOverlaps },
    units, sharedRenderings, items,
  };
  const revision = "v1-" + sha256(JSON.stringify(payload)).slice(0, 24);
  return { ...payload, revision };
}

export function serializeGreekVocabulary(course) {
  const { items, ...metadata } = course;
  return JSON.stringify(metadata, null, 2).slice(0, -2) + ',\n  "items": [\n'
    + items.map(item => "    " + JSON.stringify(item)).join(",\n") + "\n  ]\n}\n";
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const mode = process.argv[2];
  assert(["--write", "--check"].includes(mode), "Specify --write or --check");
  const root = fileURLToPath(new URL("../staging-assets/", import.meta.url));
  const read = path => readFile(join(root, path));
  const alphabet = validateGreekAlphabet(JSON.parse(await read(greekAlphabetPath)));
  const course = await buildGreekVocabulary(async name => JSON.parse(await read(name)), read);
  const contents = serializeGreekVocabulary(course);
  if (mode === "--write") await writeFile(join(root, greekVocabularyPath), contents);
  else assert.equal(await read(greekVocabularyPath).then(bytes => bytes.toString("utf8")), contents,
    "Greek vocabulary course differs from a fresh build");
  console.log(JSON.stringify({ revision: course.revision, totals: course.totals, units: course.units.length,
    exerciseEvidence: course.exerciseEvidence, letters: alphabet.letters.length }));
}
