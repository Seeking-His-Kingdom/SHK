import assert from "node:assert/strict";
import test from "node:test";
import { URLSearchParams } from "node:url";
import { makeScsTerms, scsCsv, scsExample, searchScs } from "../../app/shared/scripture/scs-search.ts";

const terms = [
  ...makeScsTerms("greek", [
    { id: "G3056", lemma_unicode: "λόγος", lemma_translit: "lógos", definition: "a saying or word", kjv_def: ":--word", partsOfSpeech: ["Noun"] },
    { id: "G4100", lemma_unicode: "πιστεύω", lemma_translit: "pisteuō", definition: "to trust", kjv_def: ":--believe", partsOfSpeech: ["Verb"] },
    { id: "G0033", lemma_unicode: "ἄγε", lemma_translit: "age", definition: "come now", kjv_def: null, partsOfSpeech: ["Particle"] },
  ], { G3056: [["MAT", 24, 21, 5, "32"], ["JHN", 42, 36, 1, "1"]], G4100: [["JHN", 112, 86, 1, "7"]] }),
  ...makeScsTerms("hebrew", [
    { id: "H0430", lemma_unicode: "אֱלֹהִים", lemma_translit: "ʼelohiym", definition: "God", kjv_def: "God, gods", partsOfSpeech: ["Noun Masculine"] },
    { id: "H3056", lemma_unicode: "יְהְדִּי", lemma_translit: "yehdi", definition: "a name", kjv_def: null, partsOfSpeech: ["Proper Name", "Noun"] },
  ], { H0430: [["GEN", 218, 189, 1, "1"]] }),
];
const search = params => searchScs(terms, new URLSearchParams(params));
const ids = params => search(params).map(match => match.term.id);

test("looks up normalized numbers, original words, transliterations and English renderings", () => {
  assert.deepEqual(ids({ q: " g 03056 " }), ["G3056"]);
  assert.deepEqual(ids({ q: "3056" }), ["G3056", "H3056"]);
  assert.deepEqual(ids({ q: "ΛΟΓΟΣ" }), ["G3056"]);
  assert.deepEqual(ids({ q: "elohiym" }), ["H0430"]);
  assert.deepEqual(ids({ q: "believe" }), ["G4100"]);
  assert.deepEqual(ids({ q: "G33" }), ["G0033"]);
  assert.deepEqual(ids({ q: "G33", testament: "new" }), []);
});

test("uses the selected books for counts, bounds, sorting and the example", () => {
  const [word] = search({ q: "logos", book: "JHN", max: "42" });
  assert.deepEqual([word.tagged, word.verses, scsExample(word.books[0])], [42, 36, "John 1:1"]);
  assert.deepEqual(ids({ q: "logos", book: "JHN", max: "41" }), []);
  const scope = [["book", "GEN"], ["book-from", "MAT"], ["book-to", "JHN"], ["sort", "frequency"]];
  assert.deepEqual(ids(scope), ["H0430", "G4100", "G3056"]);
  assert.deepEqual(ids([...scope, ["testament", "new"]]), ["G4100", "G3056"]);
  assert.deepEqual(ids({ "book-from": "MAT" }), ["G3056"]);
  assert.deepEqual(ids({ book: "GEN", testament: "new" }), []);
  assert.deepEqual(ids({ sort: "books" }).slice(0, 1), ["G3056"]);
});

test("groups dictionary parts of speech and preserves initial-letter ranges", () => {
  assert.deepEqual(ids({ pos: "Noun" }), ["G3056", "H0430"]);
  assert.deepEqual(ids({ "greek-letter": "Λ" }), ["G3056"]);
  assert.deepEqual(ids({ "greek-letter-from": "Λ", "greek-letter-to": "Π" }), ["G3056", "G4100"]);
  assert.deepEqual(ids({ language: "hebrew", "greek-letter": "Λ", "hebrew-letter": "א" }), ["H0430"]);
});

test("combines part-of-speech choices and removes mixed-label proper names when unchecked", () => {
  assert.deepEqual(ids([["pos", "Noun"], ["pos", "Verb"]]), ["G3056", "G4100", "H0430"]);
  assert.deepEqual(ids([["pos", "Noun"], ["pos", "Proper Name"]]), ["G3056", "H0430", "H3056"]);
  assert.deepEqual(ids({ pos: "Proper Name" }), ["H3056"]);
  assert.deepEqual(ids({ pos: "" }), []);
  assert.equal(search({}).length, terms.length);
  assert.equal(scsCsv(search([["pos", "Noun"], ["pos", "Verb"]])).split("\r\n").length, 4);
});

test("exports the scoped results in display order with references and no copied verse text", () => {
  const csv = scsCsv(search({ book: "JHN", sort: "frequency" }));
  const [header, first, second] = csv.split("\r\n");
  assert(header.includes('"KJV tagged occurrences"'));
  assert(first.startsWith('"G4100"'));
  assert(second.includes('"42","36","John","John 1:1"'));
  assert.equal(csv.split("\r\n").length, 3);
});
