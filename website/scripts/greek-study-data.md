# Greek Strong’s study data

The [Greek study index](../staging-assets/scripture/strongs/greek-study/v1/index.json) records each source, license, archive checksum, edition revision, and chapter checksum. The [Greek Strong’s dictionary](../staging-assets/scripture/strongs/greek.v2.json) is keyed by Strong’s number. It has labels for 5,523 entries. The 101 reserved numbers remain unclassified.

## Labels and occurrences

The dictionary uses broad parts of speech from the Translators Brief lexicon of Extended Strong’s for Greek. Credit [STEP Bible](https://www.STEPBible.org) and its [pinned TBESG source](https://github.com/STEPBible/STEPBible-Data/blob/5de0a47f35f0fc13dfe1430d104e5db8a4285f9c/Lexicons/TBESG%20-%20Translators%20Brief%20lexicon%20of%20Extended%20Strongs%20for%20Greek%20-%20STEPBible.org%20CC%20BY.txt) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). SHK selected the original Strong’s numbers and converted the source codes into English part-of-speech labels. The Greek definitions remain those of Ulrik Sandborg-Petersen’s [CC0 Strong’s Greek Dictionary](https://github.com/morphgnt/strongs-dictionary-xml).

The [lexical evidence file](../staging-assets/scripture/strongs/greek-study/v1/lexical-evidence.json) retains the source code and frequency of each attested part-of-speech prefix by Greek edition. `dictionaryCorpusDisagreements` identifies headwords whose broad categories differ between the lexicon and the editions. For `G5209`, the source explicitly identifies it as a form of `G4771`, whose pronoun classification supplies the label.

The [KJV Greek concordance](../staging-assets/scripture/strongs/kjv-greek-concordance/v1/index.json) is derived from SHK’s verified English KJV Greek word links. Each result shard stores a Strong’s ID, total linked occurrences, and matching verses as `[book, chapter, verse, occurrencesInVerse]`. The chapter checksums in the [KJV word-link index](../staging-assets/scripture/strongs/kjv-greek/v1/index.json) bind the English offsets to the exact KJV reading files.

## Edition-native word records

The Greek study index exposes three independent datasets.

| Edition | Verse word positions | Source annotations |
| --- | ---: | --- |
| Tischendorf 2.7 | 137,548 | Strong’s numbers, Greek lemmas, and Robinson morphology |
| Robinson–Pierpont 2018 | 140,121 | Strong’s numbers and Robinson morphology |
| Greek Textus Receptus | 138,014 | Strong’s numbers and 112 additional tags in separately indexed headings |

Each chapter contains an edition, revision, book, chapter number, and a map from verse label to verse text and ordered word records. A word record contains `[start, end, strongsId, lemma, morphology]`. The start is inclusive, the end is exclusive, and both measure UTF-16 code units, as in JavaScript `text.slice(start, end)`. In Python, slice the UTF-16 little-endian bytes at twice each offset before decoding. The position key is edition, revision, book, chapter, verse label, and the zero-based index in the word list.

A null lemma or morphology field means that edition’s source did not supply it. The [morphology index](../staging-assets/scripture/strongs/greek-study/v1/morphology-codes.json) lists all observed raw codes, the broad part of speech where applicable, and the [Robinson parsing reference](https://github.com/byztxt/robinson-documentation/blob/master/doc/PARSING.COD). Word positions follow each source’s own verse boundaries. The Textus Receptus verse text and tagged headings were verified against the existing SHK reading and retain its chapter checksum.

For an interlinear or a model, join Greek tokens to the dictionary by `strongsId`. Keep the edition and word position to retain context. The KJV occurrence data identifies linked English spans. A bilingual word alignment would require its own verified links between English and Greek positions.

## Rebuild

From the website directory, point the importer at a checkout containing the pinned SHK legacy commit. The importer checks all source hashes and can accept the pinned TBESG file locally with `--stepbible`.

```sh
python scripts/build-greek-study-data.py --legacy-repo /path/to/shk --check
node scripts/kjv-concordance.mjs greek
```

Omit `--check` to regenerate the native data and dictionary. The staging build verifies every emitted chapter hash, token span, Textus Receptus reading binding, and concordance shard.
