# Refreshing the Key Scripture snapshot

The private editorial collection stays in Drive. Commit only the generated active reference IDs and public metadata in `app/data/key-scripture.v1.json`. The snapshot is shared by design. Verse Unscramble is its first consumer. Daily and Random Verse retain their own reviewed selections until separately migrated.

## At a target release

Run from the integrated website directory, where `staging-assets/scripture` holds the verified editions. Use the approved collection export path and intended tag. For example, for the v0.3.0 release candidate run

```sh
node scripts/key-scripture.mjs --source "<private collection file>" --target v0.3.0 --tag v0.3.0 --maps "<verified verse maps folder>"
node scripts/key-scripture.mjs --check
node --test app/games/versePuzzle.test.mjs
```

Review the reference changes, verify the source date and digest, check the intended tag and play a sample of both sources before tagging. Ship the snapshot in that same release commit. Record the exact commit and actual tag in the release record. Re-run with the same source and flags plus `--check` to compare a pending release with the private source without rewriting it.

For an initial preview or an owner-requested interim refresh omit `--tag`. A null release tag means this snapshot has not been prepared for a tagged release. Standard builds and deploys do not contact Drive. The reviewer roadmap has its own faster refresh cycle.

## When the Bible text changes

Running the script with no arguments regenerates the game word counts from the integrated website’s local editions. It keeps the existing selection snapshot. Each edition has a revision pin. The online game reads one passage through the shared Scripture lookup. The word-count index stores no Scripture text. When refreshing the reference snapshot, verifying a new edition or changing its revision, also pass `--maps "<verified verse maps folder>"` to rebuild `app/data/verse-key-addresses.v1.json`. The generator checks the reviewed candidate and profiles, then verifies each mapped edition’s manifest and revision against the current index. A refreshed Daily or Key Scripture snapshot can change the selection pointer without changing those edition pins. It projects active selections into the verified English, Textus Receptus and Hebrew profiles. Missing verses and discontiguous ranges are excluded. The two Septuagints remain All Verses only. Use the same maps option with `--check` to verify the derived table offline. The derived reference table is CC BY-SA 4.0 and retains source credits. The data license applies to the adapted reference table only. Check the edition mappings again if revisions or collections change. The standalone Games worktree reads the integrated copy through its loopback-only development adapter. For a different local review checkout, set `SHK_GAMES_WEBSITE` to that checkout’s website directory. Keep the website’s own verseLibrary.ts when integrating Games into the website.

Each puzzle must contain 3–35 words. Key Verses keeps each active selection together, excluding anything that cannot be read in full or fit. All Verses considers individual readable verses in the books available in each of the nine editions. A tile count is computed after removing standalone punctuation. Review any new mapping exceptions before extending the supported editions.

## Passage completeness

Check each selection independently before adding it to an edition’s pool. A missing, note-only or marker-only source verse excludes the whole range. The Hebrew profile lists unavailable source addresses separately from shared target records. Include a shared record only when the same selection covers all its source verses. For example, Psalm 13:5–6 can use the single Hebrew verse 13:6. Neither source verse alone qualifies. Keep records that would require crossing a source chapter out of these single-chapter puzzles.

The generated lists are puzzle pools. They discard the source-to-target pairing. For future changes of edition within a passage, follow the [See Scripture guidance](../app/shared/SeeScripture.md#changing-editions).
