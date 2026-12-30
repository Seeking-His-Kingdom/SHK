import { useEffect, useId, useRef, useState } from "react";
import { useLocation, useNavigationType } from "react-router";
import { ContextualLink, isPlainLinkClick } from "../ContextualLink";
import { ModalCloseButton } from "../ModalDialog";
import { NavigationIcon } from "../NavigationIcon";
import { ShareLinkButton } from "../ShareLinkButton";
import { TranslationPicker } from "../TranslationPicker";
import { currentSiteMap, favoriteVersesName } from "../site-map/current";
import { requireDestinationUrl } from "../site-map/projection";
import type { LocatedVerse, PassageRequest, RandomVerseScope, ScriptureResult } from "./lookup";
import { bookName, BookOptions, type PassageCatalog } from "./PassageBookOptions";
import { getPreviewEdition, getScripturePreview, previewEditions, previewReaderHref, readingFrom, usePreviewEdition } from "./preview";
import type { Reading } from "./preview";
import { ReaderModal } from "./ReaderDialog";
import { requestLocation } from "./reader-location";
import "./bible-reader.css";
import "./random-verse.css";

type Mode = "whole-bible" | "key-verses";
const favoritesPath = requireDestinationUrl(currentSiteMap, "favorite-verses");
type Filters = { mode: Mode; scope?: RandomVerseScope };
type DrawnReading = { reference: string; verses: readonly LocatedVerse[]; passage: PassageRequest };
type DrawResult = {
  filters: Filters;
  edition: string;
  catalog?: PassageCatalog;
  draw: number;
  reading: Reading<DrawnReading>;
};

// Restore the selection and verse when returning from Read in Context in this tab.
let lastReaderDraw: { key: string; result: DrawResult } | undefined;

function availableScope(catalog: PassageCatalog | undefined, scope: RandomVerseScope | undefined) {
  if (!scope || !catalog) return undefined;
  const book = catalog.books[scope.book];
  if (!book) return undefined;
  return book.chapters.some(({ number }) => number === scope.chapter) ? scope : { book: scope.book };
}

function referenceFor(catalog: PassageCatalog, passage: PassageRequest) {
  const location = requestLocation(passage);
  if (!location) throw new Error("Invalid random verse reference");
  const { book, chapter, verse, endChapter, endVerse } = location;
  let reference = bookName(book, catalog) + " " + chapter + ":" + verse;
  if (endVerse) reference += "–" + (endChapter && endChapter !== chapter ? endChapter + ":" : "") + endVerse;
  return reference;
}

async function readVerse(catalog: PassageCatalog, reference: string): Promise<ScriptureResult<readonly LocatedVerse[]>> {
  const result = await catalog.lookup.getVerse(reference);
  return result.ok ? { ok: true, value: [result.value] } : result;
}

// The curated references are KJV addresses. Only use the same address when the
// surrounding chapters have the same numbered verse slots in both editions.
async function matchingNumbering(source: PassageCatalog, target: PassageCatalog, book: string, first: number, last: number) {
  for (let chapter = first; chapter <= last; chapter++) {
    const address = book + "." + chapter;
    const [original, translated] = await Promise.all([source.lookup.getChapter(address), target.lookup.getChapter(address)]);
    if (!original.ok || !translated.ok) {
      const problem = !original.ok ? original : translated;
      if (!problem.ok && problem.status === "outside-coverage") return false;
      throw new Error("Could not check Key Verse numbering");
    }
    const labels = (result: typeof original.value) => result.verses.flatMap(verse => verse.covers).join(",");
    if (labels(original.value) !== labels(translated.value)) return false;
  }
  return true;
}

async function drawKeyVerse(catalog: PassageCatalog): Promise<Reading<DrawnReading>> {
  const original = await getScripturePreview("kjv");
  const sameEdition = catalog.lookup.edition === original.lookup.edition;
  const candidates = original.keyVerses.filter(({ start }) => catalog.books[start.split(".")[0]!]);
  while (candidates.length) {
    const [selection] = candidates.splice(Math.floor(Math.random() * candidates.length), 1);
    if (!selection) break;
    const { start, end } = selection;
    const passage = end ? { kind: "range", start, end } as const : { kind: "verse", reference: start } as const;
    if (!sameEdition) {
      const location = requestLocation(passage);
      if (!location || !await matchingNumbering(original, catalog, location.book, Number(location.chapter),
        Number(location.endChapter ?? location.chapter))) continue;
    }
    const reading = readingFrom(end ? await catalog.lookup.getRange(start, end) : await readVerse(catalog, start));
    if (reading.status === "error") return reading;
    if (reading.status === "ready") {
      const verses = reading.value.filter(({ verse }) => verse.text.trim());
      if (!sameEdition && (
        verses[0]?.verse.covers[0] !== start.split(".").at(-1)
        || verses.at(-1)?.verse.covers.at(-1) !== (end ?? start).split(".").at(-1)
      )) continue;
      if (verses.length) return { status: "ready", value: { reference: referenceFor(catalog, passage), verses, passage } };
    }
  }
  return { status: "unavailable" };
}

async function drawVerse(catalog: PassageCatalog, filters: Filters): Promise<Reading<DrawnReading>> {
  if (filters.mode === "key-verses") return drawKeyVerse(catalog);
  const reading = await catalog.lookup.getRandomVerse(Math.random(), availableScope(catalog, filters.scope));
  if (!reading.ok) return readingFrom(reading);
  const { book, chapter, verse } = reading.value;
  const verseAddress = (label: string) => `${book}.${chapter}.${label}`;
  const first = verse.covers[0] ?? verse.label;
  const last = verse.covers.at(-1) ?? first;
  const passage = first === last
    ? { kind: "verse", reference: verseAddress(first) } as const
    : { kind: "range", start: verseAddress(first), end: verseAddress(last) } as const;
  return { status: "ready", value: { reference: referenceFor(catalog, passage), verses: [reading.value], passage } };
}

function DrawOptions({ kind, edition, catalog, scope, onClose, onEdition, onScope }: {
  kind: "edition" | "passage";
  edition: string;
  catalog: PassageCatalog | undefined;
  scope: RandomVerseScope | undefined;
  onClose: () => void;
  onEdition: (edition: string) => void;
  onScope: (scope: RandomVerseScope | undefined) => void;
}) {
  const heading = useId();
  const [chosenEdition, chooseEdition] = useState(edition);
  const [book, setBook] = useState(scope?.book ?? "");
  const [chapter, setChapter] = useState(scope?.chapter?.toString() ?? "");
  const chapters = catalog?.books[book]?.chapters;
  return (
    <ReaderModal titleId={heading} onClose={onClose}>
      <form onSubmit={event => {
        event.preventDefault();
        if (kind === "edition") onEdition(chosenEdition);
        else onScope(book ? { book, chapter: chapter ? Number(chapter) : undefined } : undefined);
        onClose();
      }}>
        <div className="modal-heading">
          <h2 id={heading}>{kind === "edition" ? "Bible translation" : "Choose a passage"}</h2>
          <ModalCloseButton label={kind === "edition" ? "Close translation picker" : "Close passage picker"} onClose={onClose} />
        </div>
        {kind === "edition" ? <TranslationPicker editions={previewEditions} value={chosenEdition} onChange={chooseEdition} />
          : catalog && <>
            <label>Book
              <select value={book} onChange={event => { setBook(event.currentTarget.value); setChapter(""); }}>
                <option value="">All books</option>
                <BookOptions catalog={catalog} />
              </select>
            </label>
            <label>Chapter
              <select value={chapter} disabled={!chapters?.length} onChange={event => setChapter(event.currentTarget.value)}>
                <option value="">All chapters</option>
                {chapters?.map(({ number }) => <option key={number} value={number}>{number}</option>)}
              </select>
            </label>
          </>}
        <div className="reader-dialog__actions">
          <button type="submit">{kind === "edition" ? "Use translation" : "Set passage"}</button>
        </div>
      </form>
    </ReaderModal>
  );
}

export default function RandomVerseTool() {
  const { key } = useLocation();
  const navigation = useNavigationType();
  const [restored] = useState(() => navigation === "POP" && lastReaderDraw?.key === key ? lastReaderDraw.result : null);
  const [filters, setFilters] = useState<Filters>(restored?.filters ?? { mode: "whole-bible" });
  const [override, setOverride] = useState(restored?.edition);
  const [draw, setDraw] = useState(restored?.draw ?? 0);
  const [result, setResult] = useState<DrawResult | null>(restored);
  const [control, setControl] = useState<"edition" | "passage" | null>(null);
  const passageButton = useRef<HTMLButtonElement>(null);
  const defaultEdition = usePreviewEdition();
  const edition = override ?? defaultEdition;
  const editionInfo = previewEditions.find(item => item.id === edition);

  useEffect(() => {
    if (restored?.filters === filters && restored.edition === edition && restored.draw === draw) return;
    let active = true;
    async function loadDraw() {
      let catalog: PassageCatalog | undefined;
      let reading: Reading<DrawnReading>;
      try {
        catalog = await getPreviewEdition(edition);
        if (!active) return;
        reading = await drawVerse(catalog, filters);
      } catch {
        reading = { status: "error" };
      }
      if (active) setResult({ filters, edition, catalog, draw, reading });
    }
    void loadDraw();
    return () => { active = false; };
  }, [filters, edition, draw, restored]);

  const catalog = result?.edition === edition ? result.catalog : undefined;
  const scope = availableScope(catalog, filters.scope);
  const scopeLabel = scope && catalog
    ? bookName(scope.book, catalog) + (scope.chapter ? " " + scope.chapter : "") : "All books";
  const reading = result?.filters === filters && result.edition === edition && result.draw === draw ? result.reading : undefined;
  const rendered = reading?.status === "ready" ? reading.value : null;
  const readerHref = rendered && previewReaderHref(edition, rendered.passage);
  const wholeBible = filters.mode === "whole-bible";

  return (
    <div className="reader random-verse">
      <div className="reader__toolbar random-verse__toolbar">
        <div className="random-verse__source" role="group" aria-label="Verse source">
          <button type="button" aria-pressed={wholeBible}
            onClick={() => { if (!wholeBible) setFilters({ ...filters, mode: "whole-bible" }); }}>Whole Bible</button>
          <button type="button" aria-pressed={!wholeBible}
            onClick={() => { if (wholeBible) setFilters({ ...filters, mode: "key-verses" }); }}>Favorite Verses</button>
        </div>
        <div className="random-verse__filters" role="group" aria-label="Draw options">
          <button type="button" aria-haspopup="dialog" aria-label={`Change Bible translation, ${edition.toUpperCase()} selected`}
            onClick={() => setControl("edition")}>
            {edition.toUpperCase()}<NavigationIcon name="chevron" />
          </button>
          {wholeBible && <div className="random-verse__passage">
            <button type="button" className="reader__passage" ref={passageButton} aria-haspopup="dialog" disabled={!catalog}
              aria-label={`Choose a passage, ${scopeLabel} selected`} onClick={() => setControl("passage")}>
              <span>{scopeLabel}</span><NavigationIcon name="chevron" />
            </button>
            {scope && <button type="button" className="random-verse__clear" aria-label="Clear passage filter"
              title="Clear passage filter" onClick={() => {
                passageButton.current?.focus();
                setFilters({ ...filters, scope: undefined });
              }}>
              <NavigationIcon name="close" />
            </button>}
          </div>}
        </div>
      </div>

      <div className="random-verse__body">
        {!wholeBible && <p className="random-verse__note">
          <ContextualLink to={favoritesPath}>Browse {favoriteVersesName}</ContextualLink>
          {edition !== "kjv" && <> · Draws from favorites with matching KJV numbering.</>}
        </p>}
        <div className="random-verse__result" aria-live="polite" aria-busy={!reading}>
          {rendered ? <>
            <h2>{rendered.reference}</h2>
            <blockquote className="content-page__scripture" lang={editionInfo?.language} dir={editionInfo?.direction}>
              {rendered.verses.map(({ book, chapter, verse }) => (
                <p key={`${book}.${chapter}.${verse.label}`}>{verse.text}</p>
              ))}
            </blockquote>
          </> : <p>{reading?.status === "error" ? "This reading could not be loaded."
            : reading ? "No verses are available for this selection." : "Loading a verse…"}</p>}
        </div>
        <div className="random-verse__actions">
          <button type="button" onClick={() => setDraw(value => value + 1)}>
            {reading?.status === "error" ? "Try Again" : "New Verse"}
          </button>
          {readerHref && <ContextualLink to={readerHref} onClick={event => {
            if (result && isPlainLinkClick(event)) lastReaderDraw = { key, result };
          }}>Read in Context <NavigationIcon name="arrow-right" /></ContextualLink>}
          {readerHref && rendered && <ShareLinkButton label="Share verse" path={readerHref}
            title={`${rendered.reference} (${edition.toUpperCase()})`} />}
        </div>
      </div>

      {control && <DrawOptions kind={control} edition={edition} catalog={catalog} scope={scope}
        onClose={() => setControl(null)} onEdition={setOverride} onScope={next => setFilters({ ...filters, scope: next })} />}
    </div>
  );
}
