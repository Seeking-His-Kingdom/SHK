# Strong’s Concordance Search usage data

The [SCS usage manifest](../staging-assets/scripture/strongs/scs/v1/index.json) identifies the KJV revision and checksums for the reading manifest, Greek and Hebrew dictionaries, word links, and concordance indexes. Each concordance index pins its own shards. The separate [SCS pin](../staging-assets/scs-usage.json) identifies the derived manifest. The source files remain the authorities for dictionary text and Scripture.

The manifest lists two usage files keyed by Strong’s ID. Each value is a list of rows in KJV book order. A row contains `[book, taggedOccurrences, linkedVerses, exampleChapter, exampleVerse]`. The example is the first linked verse for that ID within the book, using the KJV’s own labels. Consumers can combine the selected books to get counts and use the book catalog to group them by testament. The manifest’s `linkedVerses` totals count ID–verse pairs. A verse linked to two IDs contributes once to each. To browse or search all headwords, join to the dictionary. A dictionary entry with no usage row has zero linked KJV occurrences. Reserved IDs do not appear in the usage files.

Frequency uses KJV tagged occurrences. `linkedVerses` counts each verse once for each ID, regardless of how many tags it has. For example, G3056 has 42 tagged occurrences in 36 verses in John and H0430 has 218 in 189 verses in Genesis. These are KJV usage counts. An original-language edition would need its own counts.

The raw tags do not reliably identify complete English renderings. John 6:60 has separate G3056 tags on “an” and “saying,” although the three pinned Greek editions each contain one corresponding G3056 token in that verse. The current export carries book counts and verse examples. SCS can search the dictionary’s KJV rendering field. Counted English rendering rankings need verified rules for recovering split phrases and distinguishing separate occurrences before publication.

Run from the Website directory:

```sh
node scripts/scs-usage.mjs
node scripts/scs-usage.mjs --check
```

The first command rebuilds the three derived JSON files and their pin. The second compares every byte with a fresh derivation from the pinned inputs. Protected staging independently rebuilds and verifies the output against the Scripture artifacts. The development server serves the manifest and two language files through the existing local Scripture preview route.
