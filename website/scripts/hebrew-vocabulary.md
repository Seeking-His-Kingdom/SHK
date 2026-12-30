# Hebrew Strong’s Vocabulary data

The [course](../staging-assets/scripture/strongs/hebrew-vocabulary/v1/course.json) contains all 8,574 Strong’s entries linked in the KJV Old Testament, including the Aramaic entries in the Hebrew-numbered index. It begins with the 3,396 entries linked in Genesis through Deuteronomy, in order of their Torah link frequency. The rest are ranked by Old Testament link frequency. Ties are ordered by Strong’s number. Each stage uses 20 entries per unit and ends with a shorter unit if necessary.

The generator reads the pinned KJV chapter text, KJV Hebrew Strong’s word links, Hebrew Strong’s dictionary, and Strong’s Concordance Search usage. It checks every per-book link count, linked verse count, and first reference against the usage index across all 929 Old Testament chapters. Coverage in the two progress views is weighted by linked occurrences over 57,594 Torah links or 226,772 Old Testament links. The displayed percentage measures vocabulary coverage of those links.

Each record keeps up to four observed KJV renderings with occurrence counts. The derivation normalizes case, spacing, apostrophes, and punctuation at phrase edges. The same lexical data supplies word forms, transliterations, source KJV rendering lists, and part-of-speech labels. The app gives credit in Sources and Attributions, including the Open Scriptures Hebrew Lexicon and its part-of-speech catalogs under CC BY 4.0. [Open Scriptures Hebrew Lexicon](https://github.com/openscriptures/HebrewLexicon)

## Exercise evidence and editorial work

- Algorithmic choices use exact observed KJV renderings confirmed against the lexicon’s rendering list. The comparison uses base phrases after removing parenthetical variants. The first unit’s 20 preferred cues were selected with AI assistance and checked against observed word links. Terms without adequate question evidence remain available for study.
- The code avoids the same unpointed headword, shared renderings, and the explicitly reviewed overlap groups. This reduces ambiguous distractors. The complete lexicon has no exhaustive synonym annotation.
- Six AI-assisted contextual examples use verified KJV references and exact UTF-16 offsets. The generator verifies each blank’s unique source link and checks the chosen alternatives for observed rendering overlap.
- Study and review use the same pool-based choices and programmatically varied verse questions as the Greek course. [Shared exercise selection](greek-vocabulary.md#exercise-evidence)
- The [alphabet guide](../staging-assets/scripture/strongs/hebrew-vocabulary/v1/alphabet.json) contains original AI-assisted English sound cues for a modern Israeli classroom pronunciation. It includes the five final forms and eight pointed vowel examples. [Yale University Press Biblical Hebrew reading and writing introduction](https://drupal.yalebooks.yale.edu/sites/default/files/files/Media/Biblical%20Hebrew/Kittel_readwrite.pdf)

## Rebuild and verify

Run from the Website directory using the pinned staging assets.

```powershell
node scripts/hebrew-vocabulary.mjs --write
node scripts/hebrew-vocabulary.mjs --check
node --test tests/scripture/hebrew-vocabulary.test.mjs
```

The protected staging guard independently regenerates the course from the artifact’s source assets and verifies the alphabet guide. The local Website preview serves the data from the same Scripture preview family as the Greek course. The Hebrew and Greek progress formats share the review rules and use independent browser keys and course revisions.
