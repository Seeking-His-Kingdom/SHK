# See Scripture

Use `SeeScripture` for contextual reading in a page, game, Help dialog or parent note. The full card is the default. Keep the reader itself consistent across entry points.

```tsx
import { SeeScripture } from "../shared/SeeScripture";

<SeeScripture source="John 3:16–18" edition="KJV" />

<p>Read <SeeScripture source="Psalm 23" variant="compact" /> for context.</p>

<SeeScripture source="Genesis 8:11" label="Read the account" />
```

- The default card shows a book icon, the action, reference and edition. The compact button shows the reference or the supplied label. Use `className` to adjust the button. For a different layout, supply noninteractive children and a clear `label` for assistive technology.
- Give each picture or distinct reading its own trigger. Use one trigger for several selections that belong together. For example, `<SeeScripture source="Matthew 2:1–2, 9–10" edition="BBE" />` shows verses 1–2 and 9–10 separately. The chapter view highlights both ranges. A chapter citation opens directly. Closing returns to the trigger. Mount the control only when the reader may see the citation, such as after checking an answer.
- Pass the source edition when using stored citations. The popup supports KJV, WEB Updated (U.S.), ASV, BSB and BBE. Use the local code WEB for the updated edition. KJV is the default for literal references. Other editions and unsupported citation formats remain text. Use the full English book name, including either Psalm or Psalms, then chapter and optional verses. Commas continue in the same chapter or introduce a new chapter number as in `Exodus 31:18, 32:15`. Use a semicolon before a new full reference as in `Matthew 28:1–10; Luke 24:36–49`. A span such as `Jonah 1:17–2:1` has a section for each chapter.
- The popup uses the Bible reader’s `readReaderPassages` for the selections and the same edition’s chapter data for context. For multi-chapter readings, each chapter has one button after its last selection. Back to passages restores the button and reading position, including after a change in screen size. A failed selection keeps the entire reading unavailable with a retry option.
- Keep edition lookup in `scripture/citationChapter.ts`. Both previews use the shared Scripture service. Keep the original text, including paragraph markers, and never substitute another edition when a lookup fails.

## Open in Bible

Open in Bible shows the full reader over the current passage. The reader’s Back control, browser Back and Escape restore the same popup, selection and game. Changing chapters updates the current reader entry so one Back still returns to the reference. Game progress stays in memory. A copied reader URL opens the standalone Bible page.

Use the Site Map destination `immersive-bible` with the loaded book code, edition and exact range. For example, `edition=bbe&ref=JHN.21.6-8`. Repeat the ref parameter in reading order for multiple selections, for example `edition=bbe&ref=MAT.2.1-2&ref=MAT.2.9-10`. The game and standalone Reader both run on the same site in local previews and on protected staging. Both entry points use the same shared reader in the public build.

## Changing editions

Keep today’s reader on the cited edition. When a feature offers to keep the same passage across editions, use the Website helper `resolveTranslationSwitch` in `app/shared/scripture/lookup.ts` once integrated. Supply a reviewed match for the full selection and both edition revisions. Matching numbers or membership in a Key Verses pool cannot establish a match.

- Only an `equivalent` result can replace the selected passage. Check the complete selection, including interior verses and shared records, before supplying a match.
- For `chapter-only`, keep the original citation. A reader can offer the available chapter as a separate browsing option with an explanation and no highlighted verse. Never use that chapter as the answer, evidence or score for a game.
- On failure, retain the original reading and explain that the requested passage is unavailable. Keep deferred Septuagint matches out of automatic switching.

Choosing an edition for a new Verse Unscramble puzzle starts a fresh selection in that edition. It does not carry a passage between editions.
