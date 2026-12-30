# Greek Strong’s Vocabulary data

The [course](../staging-assets/scripture/strongs/greek-vocabulary/v1/course.json) is the complete generated sequence. Its first stage ranks Strong’s entries by the number of their KJV links wholly within red-letter speech spans. The second stage ranks the remaining linked New Testament entries by their KJV New Testament link counts. Strong’s numbers break ties. Units use 20 entries, with a shorter unit at the end of each stage. The course records both occurrence weights and the respective scope totals. A UI can use those totals to label vocabulary coverage as the share of KJV-linked occurrences.

The source dictionary and the Strong’s Concordance Search data provide meanings, book occurrence counts, and part-of-speech labels by ID. The generator checks each book’s occurrence count, verse count, and first reference against the pinned usage index. Each course entry lists up to four common observed renderings from the scope used to rank its stage. Rendering counts group the exact normalized text at the source offsets. The normalization changes case, spacing, apostrophes, and punctuation at the edges of the phrase.

## Exercise evidence

- `choiceCandidates` are observed renderings that also appear as a plain phrase in the same dictionary entry’s KJV rendering list. Treat them as evidence when selecting choices. Use the full lexical entry for study and for checking the intended sense in ambiguous cases.
- `sharedRenderings` lists the other Strong’s IDs with each shared displayed phrase, using occurrences across the entire linked New Testament. The reviewed overlaps also flag cases such as two entries with the same modern English translation. These records help exclude ambiguous distractors. Semantic checks still apply when choosing sentence contexts or matching pairs.
- `contextBlanks` supplies source-checked KJV examples and reviewed distractors. Use the reference and UTF-16 offsets to remove the linked text from the pinned verse. The course item supplies the answer ID. The generator verifies that each example keeps one exact source link and that its distractors lack the same observed rendering. The hand-reviewed examples cover both stages.
- A linked fragment such as **of** for **πατήρ** stays visible in the source counts. The full definition and unambiguous source evidence govern exercise wording. Entries with wider or sparsely linked meanings may need an additional reviewed clue. The course inventory includes those entries and reports how many have direct choice candidates or contextual blanks.

Study and Daily Review choose alternatives from the learner’s Study and Review pools. Free Practice draws from its selected pool. The quiz alternates between showing the headword, showing the English cue, and showing a KJV verse with a blank. Verse questions sample the existing Strong’s concordance by attempt number and use the exact KJV word-link offsets. A blank requires a single Strong’s ID and an observed rendering. Choices that share that rendering are excluded. If no sampled verse qualifies, the quiz uses a word question. This selection is programmatic and uses the existing pinned assets and saved course revisions.

## Source credit

See the [Greek study data notes](greek-study-data.md) for the KJV, Ulrik Sandborg-Petersen Greek dictionary, and STEP Bible part-of-speech sources already used by the site. Programmatic derivation supplies sequence membership, counts, and exact shared renderings. The context selections, reviewed overlap groups, and alphabet sound cues are AI-assisted SHK editorial work.

The [alphabet guide](../staging-assets/scripture/strongs/greek-vocabulary/v1/alphabet.json) uses classroom Erasmian pronunciation with original written cues. It distinguishes names, letter forms, transliteration, and approximate sound. Bill Mounce’s chart served as a reference for the pronunciation convention. [Greek Alphabet with Erasmian Pronunciation](https://bsg.billmounce.com/Alphabet%20%28Erasmian%29.pdf)

## Rebuild and verify

Run from the Website directory using the pinned staging assets.

```powershell
node scripts/greek-vocabulary.mjs --write
node scripts/greek-vocabulary.mjs --check
node --test tests/scripture/greek-vocabulary.test.mjs
```

The generator prints the counts and revision. The protected staging guard regenerates the course from the artifact’s source assets and verifies both the course and alphabet guide. The local Website preview exposes them under `__shk-scripture-preview/scripture/strongs/greek-vocabulary/v1/` for review. The public build contains neither asset.
