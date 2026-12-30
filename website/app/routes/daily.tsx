import { PageHeading } from "../shared/PageHeading";
import { ContextualLink } from "../shared/ContextualLink";
import { useEffect, useState, useSyncExternalStore } from "react";
import bibleInAYear from "../data/bible-in-a-year.v1.json";
import kjvChapterLengths from "../data/kjv-chapter-lengths.v1.json";
import type { LocatedVerse, ScriptureChapter } from "../shared/scripture/lookup";
import {
  getScripturePreview, previewReaderHref, readingFrom, scripturePreviewEnabled, usePreviewEdition,
} from "../shared/scripture/preview";
import type { Reading } from "../shared/scripture/preview";

const planByDate: Readonly<Record<string, { day: number; passages: readonly string[] } | undefined>> = bibleInAYear.readingsByDate;
const kjvBooks: Readonly<Record<string, { id: string; chapterLengths: readonly number[] } | undefined>> = kjvChapterLengths;

// Open Bible Data uses a different verse numbering scheme for these two readings.
const kjvReferences: Readonly<Record<string, string | undefined>> = {
  "3 John 1:13–15": "3 John 1:13–14",
  "Revelation 12:18–13:18": "Revelation 13:1–18",
};

function getChapterLinks(reference: string) {
  const [, name, startChapter, startVerse, endChapter, endVerse] =
    /^(.+) (\d+):(\d+)(?:–(?:(\d+):)?(\d+))?$/.exec(reference) ?? [];
  if (!name || !startChapter || !startVerse) return [];

  const book = kjvBooks[name];
  if (!book) return [];

  const first = Number(startChapter);
  const last = Number(endChapter ?? startChapter);
  return book.chapterLengths.slice(first - 1, last).map((chapterLength, offset) => {
    const chapter = first + offset;
    const from = chapter === first ? startVerse : "1";
    const to = chapter === last ? endVerse ?? startVerse : String(chapterLength);
    const range = from === to ? from : `${from}-${to}`;
    return {
      reference: `${name} ${chapter}:${range.replace("-", "–")}`,
      youVersion: `https://www.bible.com/bible/1/${book.id}.${chapter}.${range}.KJV`,
    };
  });
}

function DevotionalReadings({ passages }: { passages: readonly string[] }) {
  const references = passages.map((passage) => kjvReferences[passage] ?? passage);
  const chapters = references.flatMap(getChapterLinks);
  const search = references.join("; ").replaceAll("–", "-");
  const gateway = new URLSearchParams({ search, version: "KJV" });
  const blueLetterBible = new URLSearchParams({ mvText: search, t: "KJV" });

  return (
    <>
      <ul>
        {references.map((reference) => <li key={reference}>{reference}</li>)}
      </ul>
      <div className="daily-reader-options">
        <a href={`https://www.biblegateway.com/passage/?${gateway}`}>Read all in Bible Gateway (KJV)</a>
        <a href={`https://www.blueletterbible.org/tools/MultiVerse.cfm?${blueLetterBible}`}>Read all in Blue Letter Bible (KJV)</a>
        <details>
          <summary>Read in YouVersion (KJV)</summary>
          <ul>
            {chapters.map(({ reference, youVersion }) => (
              <li key={reference}><a href={youVersion}>{reference}</a></li>
            ))}
          </ul>
        </details>
      </div>
    </>
  );
}

const dailyDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago",
  month: "2-digit",
  day: "2-digit",
});

function getDateKey() {
  return dailyDateFormatter.format(new Date()).replace("/", "-");
}

function subscribeToDate(onChange: () => void) {
  const interval = window.setInterval(onChange, 60_000);
  window.addEventListener("focus", onChange);
  return () => {
    window.clearInterval(interval);
    window.removeEventListener("focus", onChange);
  };
}

type DailyReadings = {
  key: string;
  selection?: { id: string; reference: string };
  verse: Reading<LocatedVerse>;
  proverb: Reading<ScriptureChapter>;
};

function useDailyScripture(dateKey: string | null, day: number | undefined, edition: string, attempt: number) {
  const [readings, setReadings] = useState<DailyReadings | null>(null);
  const key = [dateKey, edition, attempt].join("/");
  useEffect(() => {
    if (!scripturePreviewEnabled || !dateKey || day === undefined) return;
    let current = true;

    function update(reading: Partial<DailyReadings>) {
      if (current) {
        setReadings((previous) => ({
          ...(previous?.key === key ? previous
            : { key, verse: { status: "loading" }, proverb: { status: "loading" } }),
          ...reading,
        }));
      }
    }

    void getScripturePreview(edition).then(({ lookup, versesByDate }) => {
      if (!current) return;
      const selection = versesByDate[dateKey];
      update({ selection, verse: { status: selection ? "loading" : "unavailable" } });
      if (selection) {
        void lookup.getVerse(selection.id).then((result) => update({ verse: readingFrom(result) }),
          () => update({ verse: { status: "error" } }));
      }
      void lookup.getChapter("PRO." + day).then((result) => update({ proverb: readingFrom(result) }),
        () => update({ proverb: { status: "error" } }));
    }, () => update({ verse: { status: "error" }, proverb: { status: "error" } }));
    return () => { current = false; };
  }, [dateKey, day, edition, key]);
  return readings?.key === key ? readings : undefined;
}

export default function Daily() {
  // Resolve the date after hydration so the prerendered page never locks to the build date.
  const dateKey = useSyncExternalStore(subscribeToDate, getDateKey, () => null);
  const [month, day] = dateKey?.split("-").map(Number) ?? [];
  const edition = usePreviewEdition();
  const [attempt, setAttempt] = useState(0);
  const readings = useDailyScripture(dateKey, day, edition, attempt);
  const verse = readings?.verse;
  const proverb = readings?.proverb;
  const verseHref = verse?.status === "ready" && readings?.selection
    ? previewReaderHref(verse.value.edition, { kind: "verse", reference: readings.selection.id }) : null;
  const proverbHref = proverb?.status === "ready" ? previewReaderHref(proverb.value.edition, {
    kind: "chapter", reference: `${proverb.value.book}.${proverb.value.chapter}`,
  }) : null;
  const plan = dateKey ? planByDate[dateKey] : undefined;
  const retry = () => setAttempt((current) => current + 1);

  return (
    <article className="content-page" data-content-width="narrow">
      <title>Daily | Seeking His Kingdom</title>
      <PageHeading share>Daily</PageHeading>
      <div className="content-page__panel">
        <h2>Daily Verse</h2>
        {dateKey && (
          <p><strong>{readings?.selection?.reference ?? `Chapter ${month}, verse ${day}`}</strong>{verse?.status === "ready" && ` (${verse.value.edition.toUpperCase()})`}</p>
        )}
        <div aria-live="polite">
          {verse?.status === "ready" ? <blockquote className="content-page__scripture">{verse.value.verse.text}</blockquote>
            : verse?.status === "error" ? <><p>Today’s verse could not be loaded.</p><button type="button" onClick={retry}>Retry verse</button></>
            : verse?.status === "unavailable" && !readings?.selection ? <p>No Daily Verse is selected for this date.</p>
            : scripturePreviewEnabled && dateKey && (!verse || verse.status === "loading") ? <p>Loading today’s verse…</p>
            : <p>Today’s verse text is unavailable.</p>}
        </div>
        {verseHref && <p><ContextualLink to={verseHref}>Read verse in context</ContextualLink></p>}

        <section aria-labelledby="daily-proverb">
          <h2 id="daily-proverb">Daily Proverb</h2>
          {day !== undefined && (
            <p><strong>Proverbs {day}</strong>{proverb?.status === "ready" && ` (${proverb.value.edition.toUpperCase()})`}</p>
          )}
          {proverbHref && <p><ContextualLink to={proverbHref}>Open chapter in Bible Reader</ContextualLink></p>}
          <div aria-live="polite">
            {proverb?.status === "ready" ? (
              <ol>
                {proverb.value.verses.filter(({ text }) => text.trim()).map(({ label, text }) => (
                  <li key={label} value={/^[1-9]\d*$/.test(label) ? Number(label) : undefined}>{text}</li>
                ))}
              </ol>
            ) : proverb?.status === "error" ? <><p>Today’s chapter could not be loaded.</p><button type="button" onClick={retry}>Retry chapter</button></>
              : scripturePreviewEnabled && dateKey && (!proverb || proverb.status === "loading") ? <p>Loading today’s chapter…</p>
              : <p>Today’s chapter text is unavailable.</p>}
          </div>
        </section>

        <section aria-labelledby="daily-devotional">
          <h2 id="daily-devotional">Daily Devotional</h2>
          <h3>Bible in a Year</h3>
          {plan && <DevotionalReadings passages={plan.passages} />}
          {dateKey === "02-29" && <p>February 29 is a catch-up day.</p>}
        </section>

        <section aria-labelledby="daily-reflection">
          <h2 id="daily-reflection">Daily Reflection</h2>
          <p>What were your thoughts on today’s reading?</p>
          <h3>Share a Response</h3>
          <p><em>Optional sharing is still being planned.</em></p>
        </section>

        <section aria-labelledby="daily-next-steps">
          <h2 id="daily-next-steps">Next Steps</h2>
          <p><em>Next steps to be added.</em></p>
        </section>
      </div>
    </article>
  );
}
