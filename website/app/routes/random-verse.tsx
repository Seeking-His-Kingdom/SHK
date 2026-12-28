import { PageHeading } from "../shared/PageHeading";
import { useEffect, useState } from "react";
import { useLocation, useNavigationType } from "react-router";
import { ContextualLink, isPlainLinkClick } from "../shared/ContextualLink";
import {
  getScripturePreview, previewReaderHref, readingFrom, scripturePreviewEnabled, usePreviewEdition,
} from "../shared/scripture/preview";
import type { Reading } from "../shared/scripture/preview";
import type { LocatedVerse } from "../shared/scripture/lookup";

type Mode = "whole-bible" | "key-verses";
type DrawRequest = { mode: Mode; sample: number };
type DrawnReading = {
  reference: string;
  context: string;
  edition: string;
  verses: readonly LocatedVerse[];
  readerHref: string | null;
};
type DrawResult = { request: DrawRequest; edition: string; reading: Reading<DrawnReading> };

// Keep the draw available when returning from its chapter in this tab.
let lastReaderDraw: { key: string; result: DrawResult } | undefined;

async function drawScripture(request: DrawRequest, edition: string): Promise<Reading<DrawnReading>> {
  const { lookup, bookNames, keyVerses } = await getScripturePreview(edition);
  if (request.mode === "whole-bible") {
    const result = await lookup.getRandomVerse(request.sample);
    if (!result.ok) return readingFrom(result);
    const { book, chapter, verse } = result.value;
    const context = (bookNames.get(book) ?? book) + " " + chapter;
    return { status: "ready", value: {
      reference: context + ":" + verse.label, context, edition: lookup.edition, verses: [result.value],
      readerHref: previewReaderHref(lookup.edition, { kind: "verse", reference: `${book}.${chapter}.${verse.covers[0] ?? verse.label}` }),
    } };
  }

  const selection = keyVerses[Math.floor(request.sample * keyVerses.length)];
  if (!selection) return { status: "unavailable" };
  if (selection.end) {
    const result = await lookup.getRange(selection.start, selection.end);
    if (!result.ok) return readingFrom(result);
    return { status: "ready", value: {
      ...selection, edition: lookup.edition, verses: result.value,
      readerHref: previewReaderHref(lookup.edition, { kind: "range", start: selection.start, end: selection.end }),
    } };
  }
  const result = await lookup.getVerse(selection.start);
  if (!result.ok) return readingFrom(result);
  return { status: "ready", value: {
    ...selection, edition: lookup.edition, verses: [result.value],
    readerHref: previewReaderHref(lookup.edition, { kind: "verse", reference: selection.start }),
  } };
}

export default function RandomVerse() {
  const { key } = useLocation();
  const navigation = useNavigationType();
  const [restored] = useState(() => navigation === "POP" && lastReaderDraw?.key === key ? lastReaderDraw.result : null);
  const [mode, setMode] = useState<Mode>(restored?.request.mode ?? "whole-bible");
  const [request, setRequest] = useState<DrawRequest | null>(restored?.request ?? null);
  const [result, setResult] = useState<DrawResult | null>(restored);
  const edition = usePreviewEdition();

  useEffect(() => {
    if (!scripturePreviewEnabled || !request || (result?.request === request && result.edition === edition)) return;
    let current = true;
    void drawScripture(request, edition).then(
      (reading) => { if (current) setResult({ request, edition, reading }); },
      () => { if (current) setResult({ request, edition, reading: { status: "error" } }); },
    );
    return () => { current = false; };
  }, [request, edition, result]);

  const reading = result?.request === request && result.edition === edition ? result.reading : undefined;
  const rendered = reading?.status === "ready" ? reading.value : null;
  const context = rendered
    ? new URLSearchParams({ search: rendered.context, version: rendered.edition.toUpperCase() })
    : null;

  function selectMode(nextMode: Mode) {
    if (nextMode === mode) return;
    setMode(nextMode);
    if (request) setRequest({ mode: nextMode, sample: Math.random() });
  }

  return (
    <article className="content-page" data-content-width="narrow">
      <title>Random Verse | Seeking His Kingdom</title>
      <PageHeading>Random Verse</PageHeading>
      <div className="content-page__panel">
        <div className="random-verse__controls" role="group" aria-label="Verse source">
          <button type="button" aria-pressed={mode === "whole-bible"} onClick={() => selectMode("whole-bible")}>
            Whole Bible
          </button>
          <button type="button" aria-pressed={mode === "key-verses"} onClick={() => selectMode("key-verses")}>
            Key Verses
          </button>
        </div>

        <div className="random-verse__result" aria-live="polite">
          {rendered ? (
            <>
              <h2>{rendered.reference} ({rendered.edition.toUpperCase()})</h2>
              <blockquote className="content-page__scripture">
                {rendered.verses.filter(({ verse }) => verse.text.trim()).map(({ book, chapter, verse }) => (
                  <p key={[book, chapter, verse.label].join(".")}>{verse.text}</p>
                ))}
              </blockquote>
            </>
          ) : !request ? <p>Select New Verse to draw a reference.</p>
            : reading?.status === "error" ? <p>This reading could not be loaded.</p>
            : scripturePreviewEnabled && !reading ? <p>Loading the reading…</p>
            : <p>Verse text is unavailable in this preview.</p>}
        </div>

        <div className="random-verse__controls">
          <button type="button" onClick={() => setRequest({ mode, sample: Math.random() })}>New Verse</button>
          {reading?.status === "error" && request && <button type="button" onClick={() => setRequest({ ...request })}>Retry reading</button>}
          {rendered?.readerHref ? (
            <ContextualLink to={rendered.readerHref} onClick={event => {
              if (result && isPlainLinkClick(event)) lastReaderDraw = { key, result };
            }}>Read in Context</ContextualLink>
          ) : context && <a href={"https://www.biblegateway.com/passage/?" + context}>Read in Context</a>}
        </div>
      </div>
    </article>
  );
}
