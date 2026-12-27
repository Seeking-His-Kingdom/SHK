# See Scripture

Use `SeeScripture` for contextual reading in a page, game, Help dialog or parent note. The full card is the default. Keep the reader itself consistent across entry points.

```tsx
import { SeeScripture } from "../shared/SeeScripture";

<SeeScripture source="John 3:16–18" edition="KJV" />

<p>Read <SeeScripture source="Psalm 23" variant="compact" /> for context.</p>

<SeeScripture source="Genesis 8:11" label="Read the account" />
```

- The default card shows a book icon, the action, reference and edition. The compact button shows the reference or the supplied label. Use `className` to adjust the button. For a different layout, supply noninteractive children and a clear `label` for assistive technology.
- Give each distinct citation its own trigger. A verse or range opens first, with the option to read the whole chapter at the highlighted passage. A chapter opens directly. Closing returns to the trigger. Mount the control only when the reader may see the citation, such as after checking an answer.
- Pass the source edition when using stored citations. The current reader resolves KJV, which is also the default for literal references. Other editions and unsupported citation formats remain text. Use a full English book name, a chapter number and optionally a verse or contiguous range within that chapter. Both Psalm and Psalms are accepted.
- Keep edition lookup in `scripture/citationChapter.ts`. The integrated site uses the shared Scripture service. The standalone Games preview uses a loopback adapter in its place. Preserve the site adapter when integrating. Keep the original text, including paragraph markers, and never substitute another edition when a lookup fails.

## Changing editions

Keep today’s reader on the cited edition. When a feature offers to keep the same passage across editions, use the Website helper `resolveTranslationSwitch` in `app/shared/scripture/lookup.ts` once integrated. Supply a reviewed match for the full selection and both edition revisions. Matching numbers or membership in a Key Verses pool cannot establish a match.

- Only an `equivalent` result can replace the selected passage. Check the complete selection, including interior verses and shared records, before supplying a match.
- For `chapter-only`, keep the original citation. A reader can offer the available chapter as a separate browsing option with an explanation and no highlighted verse. Never use that chapter as the answer, evidence or score for a game.
- On failure, retain the original reading and explain that the requested passage is unavailable. Keep deferred Septuagint matches out of automatic switching.

Choosing an edition for a new Verse Unscramble puzzle starts a fresh selection in that edition. It does not carry a passage between editions.
