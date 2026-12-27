import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const folder = "scripture/strongs/greek-study/v1/";
const expected = {
  grctisch: { words: 137548, verses: 7939, lemmas: 137548, structure: 0, nativeMorphology: true },
  grcmt: { words: 140121, verses: 7957, lemmas: 0, structure: 0, nativeMorphology: true },
  grctr: { words: 138014, verses: 7957, lemmas: 0, structure: 112, nativeMorphology: false },
};

function verifiedAsset(article, checksums, { path, sha256 }, expectedPath) {
  assert.equal(path, expectedPath);
  assert.match(sha256, /^[0-9a-f]{64}$/u);
  const asset = article(path);
  assert(asset && !checksums.has(path), "Missing or duplicate Greek study asset: " + path);
  assert.equal(asset.sha256, sha256, "Changed Greek study asset: " + path);
  checksums.set(path, sha256);
  return JSON.parse(asset.bytes.toString("utf8"));
}

function verifyWords(row, dictionary, codes, nativeMorphology, path) {
  assert.equal(typeof row.text, "string");
  assert(Array.isArray(row.words));
  let previous = 0;
  for (const word of row.words) {
    assert.equal(word.length, 5, path);
    const [start, end, id, lemma, morphology] = word;
    assert(Number.isSafeInteger(start) && Number.isSafeInteger(end) && start >= previous && end > start && end <= row.text.length, path);
    const surface = row.text.slice(start, end);
    assert(surface.trim() === surface && /\p{Script=Greek}/u.test(surface), "Invalid Greek word span: " + path);
    assert(Object.hasOwn(dictionary, id) && dictionary[id].lemma_unicode, "Unknown Greek dictionary ID: " + id);
    assert(lemma === null || (typeof lemma === "string" && lemma.trim()), path);
    assert(nativeMorphology ? Object.hasOwn(codes, morphology) : morphology === null, "Unverified morphology: " + path);
    previous = end;
  }
  return row.words.length;
}

function verifyEdition(article, checksums, edition, dictionary, codes, tr, trReading) {
  const key = edition.edition;
  const coverage = expected[key];
  assert(coverage, "Unapproved Greek study edition");
  assert.equal(edition.revision, "v1-" + edition.source.sha256.slice(0, 24));
  assert.equal(edition.nativeMorphology, coverage.nativeMorphology);
  assert.equal(edition.chapterCount, 260);
  const expectedLocations = trReading.bookOrder.flatMap(book => trReading.books[book].chapters.map(chapter => [book, chapter]));
  assert.deepEqual(Object.keys(edition.chapters), expectedLocations.map(([book, chapter]) => book + "." + chapter.number));

  let words = 0, verses = 0, lemmas = 0, structure = 0;
  for (const [book, prior] of expectedLocations) {
    const address = book + "." + prior.number;
    const path = folder + key + "/" + book + "/" + String(prior.number).padStart(3, "0") + ".json";
    const chapter = verifiedAsset(article, checksums, edition.chapters[address], path);
    assert.equal(chapter.edition, key);
    assert.equal(chapter.revision, edition.revision);
    assert.equal(chapter.book, book);
    assert.equal(chapter.chapter, prior.number);
    const rows = Object.entries(chapter.verses);
    let previous = 0;
    for (const [verse, row] of rows) {
      const number = Number(verse);
      assert(Number.isSafeInteger(number) && String(number) === verse && number > previous, path);
      words += verifyWords(row, dictionary, codes, coverage.nativeMorphology, path);
      lemmas += row.words.filter(word => word[3] !== null).length;
      previous = number;
      verses++;
    }
    if (key === tr.id) {
      assert.equal(chapter.readingChapterSha256, prior.sha256);
      const staged = article(prior.path);
      assert.equal(staged.sha256, prior.sha256);
      const baseline = JSON.parse(staged.bytes.toString("utf8"));
      assert.deepEqual(rows.map(([verse, row]) => [verse, row.text]), baseline.verses.map(row => [row.label, row.text]));
      for (const section of chapter.structure ?? []) {
        const source = baseline.structure[section.readingStructureIndex];
        assert(source && source.marker === section.marker && source.text === section.text, path);
        structure += verifyWords(section, dictionary, codes, false, path);
      }
    } else {
      assert.equal(chapter.readingChapterSha256, undefined);
      assert.equal(chapter.structure, undefined);
    }
  }
  assert.deepEqual({ words, verses, lemmas, structure }, { words: coverage.words, verses: coverage.verses, lemmas: coverage.lemmas, structure: coverage.structure });
  assert.deepEqual([edition.source.wordCount, edition.verseCount, edition.lemmaCount, edition.structureWordCount], [words, verses, lemmas, structure]);
}

export async function addGreekStudyAssets(website, article, checksums, dictionary, tr) {
  const pin = JSON.parse(await readFile(join(website, "staging-assets", "greek-study.json"), "utf8"));
  const index = verifiedAsset(article, checksums, pin, folder + "index.json");
  assert.equal(index.format, 1);
  assert.equal(index.offsetUnit, "utf16");
  assert.deepEqual(index.wordFields, ["start", "end", "strongsId", "lemma", "morphology"]);
  assert.deepEqual(Object.keys(index.editions), Object.keys(expected));
  assert.deepEqual(pin.editions, { grctisch: 260, grcmt: 260, grctr: 260 });
  const active = Object.entries(dictionary.entries).filter(([, entry]) => entry.lemma_unicode).map(([id]) => id);
  assert.equal(active.length, 5523);
  assert.deepEqual(Object.keys(dictionary.partsOfSpeech), active);
  assert.equal(pin.labeledEntries, active.length);
  assert.equal(pin.reservedNumbers, 101);
  assert.equal(index.dictionaryLabels.dictionaryEntries, active.length);
  assert.equal(index.dictionaryLabels.labeledEntries, active.length);
  assert.equal(index.dictionaryLabels.reservedNumbers, pin.reservedNumbers);
  const credit = dictionary.source.partsOfSpeech;
  assert.equal(credit.studyIndexSha256, pin.sha256);
  assert.equal(credit.entries, active.length);
  assert.equal(credit.reservedNumbers, pin.reservedNumbers);
  assert.equal(credit.license, "CC BY 4.0");
  assert.equal(credit.licenseUrl, "https://creativecommons.org/licenses/by/4.0/");
  assert.equal(credit.url, index.stepBible.url);
  assert.equal(credit.sha256, index.stepBible.sha256);
  assert.match(credit.sha256, /^[0-9a-f]{64}$/u);
  for (const labels of Object.values(dictionary.partsOfSpeech)) {
    assert(Array.isArray(labels) && labels.length && labels.every(label => typeof label === "string" && label.trim()));
  }
  assert.equal(pin.multipleLabels, Object.values(dictionary.partsOfSpeech).filter(labels => labels.length > 1).length);
  assert.equal(index.dictionaryLabels.multipleLabels, pin.multipleLabels);
  const evidence = verifiedAsset(article, checksums, index.evidence, folder + "lexical-evidence.json");
  assert.deepEqual(Object.keys(evidence), active);
  assert.deepEqual(index.dictionaryLabels.labelsFromFormOf, { G5209: "G4771" });
  assert.equal(evidence.G5209.labelFromFormOf, "G4771");
  assert.deepEqual(dictionary.partsOfSpeech.G5209, ["Pronoun"]);
  const { codes } = verifiedAsset(article, checksums, index.codeIndex, folder + "morphology-codes.json");
  const trAsset = article("scripture/grctr/" + tr.revision + "/manifest.json");
  assert.equal(trAsset.sha256, tr.manifestSha256);
  const trReading = JSON.parse(trAsset.bytes.toString("utf8"));
  for (const [key, edition] of Object.entries(index.editions)) {
    assert.equal(edition.edition, key);
    verifyEdition(article, checksums, edition, dictionary.entries, codes, tr, trReading);
  }
}
