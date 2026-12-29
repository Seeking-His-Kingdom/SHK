import assert from "node:assert/strict";
import test from "node:test";
import { filterStrongsCatalog, strongsIdForLanguage } from "../../app/shared/scripture/strongs-catalog.ts";

const greek = [
  { id: "G0026", lemma_unicode: "ἀγάπη", lemma_translit: "agápē" },
  { id: "G3056", lemma_unicode: "λόγος", lemma_translit: "lógos" },
];
const hebrew = [{ id: "H0430", lemma_unicode: "אֱלֹהִים", lemma_translit: "ʼĕlôhîym" }];

test("normalizes Strong’s numbers within the selected language", () => {
  assert.equal(strongsIdForLanguage(" h430 ", "hebrew"), "H0430");
  assert.equal(strongsIdForLanguage("26", "greek"), "G0026");
  assert.equal(strongsIdForLanguage("G430", "hebrew"), null);
  assert.equal(strongsIdForLanguage("0", "hebrew"), null);
  assert.deepEqual(filterStrongsCatalog(greek, "26", "greek"), [greek[0]]);
  assert.deepEqual(filterStrongsCatalog(greek, "H26", "greek"), []);
});

test("finds original words and transliterations with or without marks", () => {
  assert.deepEqual(filterStrongsCatalog(greek, "", "greek"), greek);
  assert.deepEqual(filterStrongsCatalog(greek, "logos", "greek"), [greek[1]]);
  assert.deepEqual(filterStrongsCatalog(greek, "λογος", "greek"), [greek[1]]);
  assert.deepEqual(filterStrongsCatalog(hebrew, "אלהים", "hebrew"), hebrew);
  assert.deepEqual(filterStrongsCatalog(hebrew, "elohiym", "hebrew"), hebrew);
  assert.deepEqual(filterStrongsCatalog(greek, "missing", "greek"), []);
});
