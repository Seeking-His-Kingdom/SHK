import assert from "node:assert/strict";
import console from "node:console";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL, URL } from "node:url";
import { createScriptureLookup } from "../app/shared/scripture/lookup.ts";
import { buildUnits, byFrequency, byText, recordContext, recordVerse, serializeGreekVocabulary,
  studyChoices, total, unitSize } from "./greek-vocabulary.mjs";

const directory = "scripture/strongs/hebrew-vocabulary/v1/";
export const hebrewVocabularyPath = directory + "course.json";
export const hebrewAlphabetPath = directory + "alphabet.json";
const torahBooks = ["GEN", "EXO", "LEV", "NUM", "DEU"];
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const reviewedOverlaps = [
  ["H0430", "H0410", "H0433"], ["H0120", "H0376"], ["H0776", "H0127"],
  ["H0559", "H1696", "H1697"], ["H3068", "H0136"], ["H3389", "H3390"],
  ["H4428", "H4430"], ["H0259", "H2298"],
];

// Readable first-unit cues checked against the observed KJV renderings.
const introductoryCues = {
  H3068: "LORD", H1121: "son", H0559: "say", H6213: "do", H0776: "land",
  H0430: "God", H3117: "day", H4872: "Moses", H5414: "give", H0935: "come",
  H6440: "face", H3478: "Israel", H5971: "people", H0376: "man", H1696: "speak",
  H0001: "father", H7200: "see", H3947: "take", H0259: "one", H3027: "hand",
};

// Each blank selects one KJV span with one Strong's number and unrelated alternatives.
const contextExamples = {
  "GEN.1.1": { id: "H0430", phrase: "god", distractors: ["H0776", "H4428", "H0802"] },
  "GEN.1.3": { id: "H0559", phrase: "said", distractors: ["H0935", "H6213", "H7200"] },
  "EXO.3.1": { id: "H2022", phrase: "mountain", distractors: ["H6629", "H3548", "H0802"] },
  "PSA.23.1": { id: "H7462", phrase: "shepherd", distractors: ["H4428", "H0802", "H2022"] },
  "2SA.5.7": { id: "H6726", phrase: "zion", distractors: ["H1732", "H3389", "H8010"] },
  "1KI.11.26": { id: "H3379", phrase: "jeroboam", distractors: ["H1732", "H8010", "H3097"] },
};

function plainKjvRenderings(kjvDefinition = "") {
  // The lexicon marks optional words, prefixes and suffixes in parentheses.
  // Only retain the resulting phrase when it also occurs in the word links.
  let text = kjvDefinition;
  while (/\([^()]*\)/u.test(text)) text = text.replace(/\([^()]*\)/gu, "").replace(/\s+/gu, " ");
  return text;
}

export function validateHebrewAlphabet(guide) {
  assert.equal(guide.format, 1);
  assert.equal(guide.language, "hebrew");
  assert.equal(guide.letters.map(letter => letter.form).join(""), "אבגדהוזחטיכלמנסעפצקרשת");
  assert.deepEqual(guide.letters.filter(letter => letter.final).map(letter => letter.form + letter.final),
    ["כך", "מם", "נן", "פף", "צץ"]);
  for (const letter of guide.letters) {
    assert(letter.name?.trim() && letter.transliteration?.trim() && letter.sound?.trim());
  }
  assert(guide.pronunciation.convention?.trim() && guide.pronunciation.note?.trim());
  assert.match(guide.pronunciation.source.url, /^https:\/\//u);
  assert(guide.notes.length && guide.notes.every(note => note.trim()));
  assert(guide.vowels.length >= 5 && guide.vowels.every(item =>
    /^ב\p{M}+$/u.test(item.form) && item.name?.trim() && item.sound?.trim()));
  return guide;
}

export async function buildHebrewVocabulary(readPin, readAsset) {
  async function source(path, expected) {
    const bytes = await readAsset(path);
    assert.equal(sha256(bytes), expected, "Changed Hebrew vocabulary source: " + path);
    return { pin: { path, sha256: expected }, data: JSON.parse(bytes) };
  }

  const [kjv, hebrew, wordLinks, usage] = await Promise.all([
    readPin("kjv.json"), readPin("strongs-hebrew.json"), readPin("kjv-hebrew-strongs.json"), readPin("scs-usage.json"),
  ]);
  const [reading, dictionary, links, usageIndex] = await Promise.all([
    source("scripture/kjv/" + kjv.revision + "/manifest.json", kjv.manifestSha256), source(hebrew.path, hebrew.sha256),
    source(wordLinks.path, wordLinks.sha256), source(usage.path, usage.sha256),
  ]);
  const usageMeta = usageIndex.data.languages.hebrew;
  const usageData = await source(usageMeta.path, usageMeta.sha256);
  assert.equal(reading.data.edition, "kjv");
  assert.equal(reading.data.revision, kjv.revision);
  assert.equal(links.data.edition, "kjv");
  assert.equal(links.data.revision, kjv.revision);
  assert.equal(links.data.readingManifestSha256, reading.pin.sha256);
  assert.equal(usageIndex.data.readingRevision, kjv.revision);
  assert.equal(usageIndex.data.revision, usage.revision);
  assert.deepEqual(usageIndex.data.sources.reading, reading.pin);
  assert.deepEqual(usageIndex.data.sources.dictionaries.hebrew, dictionary.pin);
  assert.deepEqual(usageIndex.data.sources.wordLinks.hebrew, links.pin);

  const entries = new Map();
  for (const id of Object.keys(usageData.data)) {
    assert(/^H\d{4}$/u.test(id) && dictionary.data.entries[id]?.lemma_unicode?.trim()
      && dictionary.data.partsOfSpeech[id]?.length, "Missing Hebrew vocabulary evidence: " + id);
    entries.set(id, { books: new Map(), testamentRenderings: new Map(), contextBlanks: [] });
  }
  const allBooks = reading.data.bookOrder;
  const boundary = allBooks.indexOf("MAT");
  assert.equal(boundary, 39, "Old Testament boundary missing");
  assert.deepEqual(allBooks.slice(0, torahBooks.length), torahBooks);
  const chapters = allBooks.slice(0, boundary).flatMap(book => reading.data.books[book].chapters
    .map(({ number }) => ({ book, number, address: book + "." + number })));
  assert.equal(chapters.length, 929);
  assert.deepEqual(new Set(chapters.map(chapter => chapter.address)), new Set(Object.keys(links.data.chapters)));
  const lookup = createScriptureLookup(reading.data, readAsset, links.data.chapters);
  const verifiedContexts = new Set();
  for (const { book, number, address } of chapters) {
    const [chapter, annotations] = await Promise.all([lookup.getChapter(address), lookup.getStrongs(address)]);
    assert(chapter.ok && annotations.ok, "Invalid KJV reading or word links for " + address);
    for (const verse of chapter.value.verses) {
      const spans = annotations.value.verses[verse.label] ?? [];
      const reference = address + "." + verse.label;
      recordVerse(entries, book, number, verse, spans, []);
      if (Object.hasOwn(contextExamples, reference)) {
        recordContext(entries, reference, verse, spans, contextExamples[reference]);
        verifiedContexts.add(reference);
      }
    }
  }
  assert.deepEqual(verifiedContexts, new Set(Object.keys(contextExamples)));

  const whole = new Map(), torah = new Map();
  const renderingOwners = new Map();
  let linkedVerses = 0;
  for (const [id, entry] of entries) {
    const books = [...entry.books.values()];
    assert.deepEqual(books, usageData.data[id], "Hebrew vocabulary usage disagrees with SCS for " + id);
    whole.set(id, books.reduce((sum, row) => sum + row[1], 0));
    const torahCount = books.reduce((sum, [book, count]) => sum + (torahBooks.includes(book) ? count : 0), 0);
    if (torahCount) torah.set(id, torahCount);
    linkedVerses += books.reduce((sum, row) => sum + row[2], 0);
    for (const phrase of entry.testamentRenderings.keys()) {
      const owners = renderingOwners.get(phrase) ?? [];
      owners.push(id);
      renderingOwners.set(phrase, owners);
    }
  }
  assert.equal(total(whole), usageMeta.taggedOccurrences);
  assert.equal(entries.size, usageMeta.linkedEntries);
  assert.equal(linkedVerses, usageMeta.linkedVerses);
  const torahUnits = buildUnits("torah", [...torah].sort(byFrequency), 1);
  const remaining = [...whole].filter(([id]) => !torah.has(id)).sort(byFrequency);
  const units = [...torahUnits, ...buildUnits("remaining-old-testament", remaining, torahUnits.length + 1)];
  const orderedIds = units.flatMap(unit => unit.ids);
  assert.equal(orderedIds.length, entries.size);
  assert.equal(new Set(orderedIds).size, entries.size);
  assert.deepEqual(new Set(units[0].ids), new Set(Object.keys(introductoryCues)));
  const usedRenderings = new Set();
  const items = orderedIds.map(id => {
    const entry = entries.get(id);
    const renderings = [...entry.testamentRenderings].sort(byFrequency).slice(0, 4);
    for (const [phrase] of renderings) usedRenderings.add(phrase);
    const preferred = introductoryCues[id];
    if (preferred) assert(entry.testamentRenderings.has(preferred.toLowerCase()), "Unverified KJV cue: " + id);
    const verified = studyChoices(renderings, plainKjvRenderings(dictionary.data.entries[id].kjv_def));
    const choiceCandidates = preferred
      ? [preferred, ...verified.filter(phrase => phrase !== preferred.toLowerCase())] : verified;
    return { id, oldTestamentOccurrences: whole.get(id), torahOccurrences: torah.get(id) ?? 0,
      renderings, choiceCandidates,
      ...(entry.contextBlanks.length ? { contextBlanks: entry.contextBlanks } : {}) };
  });
  for (const [reference, { id, phrase, distractors }] of Object.entries(contextExamples)) {
    assert(!distractors.some(other => renderingOwners.get(phrase)?.includes(other)
      || reviewedOverlaps.some(group => group.includes(id) && group.includes(other))),
    "Ambiguous Hebrew vocabulary context choices: " + reference);
  }
  const sharedRenderings = Object.fromEntries([...usedRenderings].sort(byText).flatMap(phrase => {
    const owners = renderingOwners.get(phrase);
    return owners.length > 1 ? [[phrase, owners.sort(byText)]] : [];
  }));
  const payload = {
    format: 1,
    edition: "kjv",
    language: "hebrew",
    readingRevision: kjv.revision,
    sources: { reading: reading.pin, wordLinks: links.pin, dictionary: dictionary.pin,
      usageIndex: usageIndex.pin, hebrewUsage: usageData.pin },
    unitSize,
    renderingScope: "old-testament",
    totals: {
      torah: { entries: torah.size, occurrences: total(torah) },
      oldTestament: { entries: entries.size, occurrences: total(whole) },
    },
    exerciseEvidence: { entriesWithChoiceCandidates: items.filter(item => item.choiceCandidates.length).length,
      entriesWithContextBlanks: verifiedContexts.size, reviewedOverlaps },
    units, sharedRenderings, items,
  };
  return { ...payload, revision: "v1-" + sha256(JSON.stringify(payload)).slice(0, 24) };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const mode = process.argv[2];
  assert(["--write", "--check"].includes(mode), "Specify --write or --check");
  const root = fileURLToPath(new URL("../staging-assets/", import.meta.url));
  const read = path => readFile(join(root, path));
  const alphabet = validateHebrewAlphabet(JSON.parse(await read(hebrewAlphabetPath)));
  const course = await buildHebrewVocabulary(async name => JSON.parse(await read(name)), read);
  const contents = serializeGreekVocabulary(course);
  if (mode === "--write") {
    await mkdir(dirname(join(root, hebrewVocabularyPath)), { recursive: true });
    await writeFile(join(root, hebrewVocabularyPath), contents);
  } else {
    assert.equal((await read(hebrewVocabularyPath)).toString("utf8"), contents,
      "Hebrew vocabulary course differs from a fresh build");
  }
  console.log(JSON.stringify({ revision: course.revision, totals: course.totals, units: course.units.length,
    exerciseEvidence: course.exerciseEvidence, letters: alphabet.letters.length, vowels: alphabet.vowels.length }));
}
