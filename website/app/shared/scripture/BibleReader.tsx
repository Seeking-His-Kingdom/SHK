import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router";
import { ContextualLink, isPlainLinkClick, takeContextualScroll } from "../ContextualLink";
import { NavigationIcon } from "../NavigationIcon";
import { PageHeading } from "../PageHeading";
import { ShareLinkButton } from "../ShareLinkButton";
import { currentSiteMap, parallelGospelsName } from "../site-map/current";
import { requireDestinationUrl } from "../site-map/projection";
import { bookName, type PassageCatalog } from "./PassageBookOptions";
import { ExternalStudyDialog } from "./ExternalStudyDialog";
import type { SelectedStudyVerse } from "./external-study-links";
import { PassageVerses, selectVerseText } from "./PassageVerses";
import { InterlinearDialog } from "./InterlinearDialog";
import { supportsInterlinearBook } from "./interlinear-preview";
import { ReaderDialog, ReaderModal, type ReaderControl } from "./ReaderDialog";
import { getPreviewEdition, getSpeechChapterIndex, previewEditions, usePreviewEdition } from "./preview";
import type { PassageReference } from "./preview-references";
import {
  adjacentChapter, defaultReaderPassage, parseReaderLocation, readerError, readerLocation,
  readReaderChapter, readReaderPassages, readReaderResume, saveReaderResume, selectedChapterPassages, selectedExcerptPassages,
  type ReaderChapter, type ReaderPassage, type ReaderResume,
} from "./reader-location";
import { useRedLetterPreference } from "./red-letter-preference";
import { SplitViewReading } from "./SplitViewReading";
import { readSplitView, splitViewMode, supportsSplitViewBook, type SplitReading } from "./split-view-readings";
import { adjacentSpeechChapter, speechChapterCatalog, speechExcerpts, supportsWordsOfJesus, verifiedSpeechChapters, wordsOfJesusMode } from "./words-of-jesus";
import { connectionEdition, connectionForVerse, connectionSearch, parseConnectionReference, supportsConnectionGutter } from "./testament-connections-model";
import "./bible-reader.css";

type ReaderView = {
  edition: (typeof previewEditions)[number];
  catalog: PassageCatalog;
  passage: PassageReference;
  message?: string;
} & (
  | { kind: "chapter"; reading: ReaderChapter }
  | { kind: "split"; reading: SplitReading }
  | { kind: "selections"; entries: readonly ReaderPassage[] }
  | { kind: "speech"; selections: readonly PassageReference[]; entries: readonly ReaderPassage[];
      indexedChapters: readonly PassageReference[] | null }
);

const credits = requireDestinationUrl(currentSiteMap, "sources-and-attributions");
const readerPath = requireDestinationUrl(currentSiteMap, "immersive-bible");
const redLetterPath = requireDestinationUrl(currentSiteMap, "red-letter-bible");
const parallelsPath = requireDestinationUrl(currentSiteMap, "parallel-gospel");
const connectionsPath = requireDestinationUrl(currentSiteMap, "testament-connections");
const speechEditions = previewEditions.filter(edition => supportsWordsOfJesus(edition.id));
type ReaderPanel = ReaderControl | { kind: "settings" } | { kind: "interlinear"; reference: string }
  | { kind: "external-study"; verses: readonly SelectedStudyVerse[] };
type ReadingMode = typeof splitViewMode | typeof wordsOfJesusMode | null;

async function loadReader(
  search: string, preferredEdition: string, wordsOnly: boolean, allowSplit: boolean, resume: ReaderResume | null,
): Promise<ReaderView> {
  const params = new URLSearchParams(search);
  const requestedEdition = params.get("edition");
  const editions = wordsOnly ? speechEditions : previewEditions;
  const resumeEdition = resume && editions.find(item => item.id === resume.edition);
  if (resume && resumeEdition) {
    const catalog = await getPreviewEdition(resumeEdition.id);
    const result = await readReaderChapter(catalog, resume.passage);
    if (result.ok && result.value.chapter.verses.some(verse => verse.text)) {
      return { kind: "chapter", edition: resumeEdition, catalog, passage: resume.passage, reading: result.value };
    }
    if (!result.ok && (result.status === "load-failed" || result.status === "data-mismatch")) {
      throw new Error("Unable to load the saved chapter");
    }
  }
  const linkedEdition = editions.find(item => item.id === requestedEdition);
  const edition = linkedEdition ?? editions.find(item => item.id === preferredEdition) ?? editions[0];
  if (!edition) throw new Error("No Scripture editions available");

  const catalog = await getPreviewEdition(edition.id);
  const defaultPassage = defaultReaderPassage(catalog);
  if (!defaultPassage) throw new Error("No chapters available in this edition");
  let message = requestedEdition && !linkedEdition ? "The edition in this link is unavailable." : undefined;
  const references = params.getAll("ref");
  const selections = !requestedEdition || linkedEdition ? references.map(parseReaderLocation) : [];
  const first = selections[0];
  if (allowSplit && params.get("mode") === splitViewMode) {
    const requested = references.length === 0 ? defaultPassage : selections.length === 1 ? first : null;
    if (requested && supportsSplitViewBook(requested.book)) {
      const returnEdition = editions.find(item => item.id === params.get("returnEdition"))?.id ?? edition.id;
      const reading = await readSplitView(catalog, requested, returnEdition);
      const kjv = editions.find(item => item.id === "kjv");
      if (reading && kjv) return { kind: "split", edition: kjv, catalog: reading.catalog,
        passage: reading.passage, reading, message: reading.message ?? message };
      message ??= "Split View could not load both editions for this chapter.";
    } else {
      message ??= "Open one New Testament chapter to use Split View.";
    }
  }
  if (wordsOnly || params.get("mode") === wordsOfJesusMode) {
    const selected = first && selections.every(selection => selection !== null) ? selections : null;
    if (!supportsWordsOfJesus(edition.id)) {
      return { kind: "speech", edition, catalog, passage: selected?.[0] ?? defaultPassage,
        selections: selected ?? [defaultPassage], entries: [], indexedChapters: null, message };
    }
    const index = getSpeechChapterIndex().then(data => verifiedSpeechChapters(data, edition, catalog));
    const requested = selected ?? [wordsOnly ? (await index)[0] ?? defaultPassage : defaultPassage];
    const [indexedChapters, entries] = await Promise.all([index, readReaderPassages(catalog, requested)]);
    if (references.length && !selected) message ??= "This passage link is invalid.";
    return { kind: "speech", edition, catalog, passage: requested[0]!, selections: requested, entries, indexedChapters, message };
  }
  if (first && selections.length > 1 && selections.every(selection => selection !== null)) {
    const entries = await readReaderPassages(catalog, selections);
    return { kind: "selections", edition, catalog, passage: first, entries, message };
  }
  const requested = selections.length === 1 ? first : null;
  if (references.length && !requested) message ??= "This passage link is invalid.";
  if (requested) {
    const result = await readReaderChapter(catalog, requested);
    if (result.ok) return { kind: "chapter", edition, catalog, passage: requested, reading: result.value, message };
    if (result.status === "load-failed" || result.status === "data-mismatch") throw new Error("Unable to load chapter");
    message = readerError(result.status);
    if (requested.verse) {
      const context = { book: requested.book, chapter: requested.chapter };
      const chapter = await readReaderChapter(catalog, context);
      if (chapter.ok) return { kind: "chapter", edition, catalog, passage: context, reading: chapter.value, message };
      if (chapter.status === "load-failed" || chapter.status === "data-mismatch") throw new Error("Unable to load chapter");
    }
  }
  const result = await readReaderChapter(catalog, defaultPassage);
  if (!result.ok) throw new Error("Unable to load the first chapter");
  return { kind: "chapter", edition, catalog, passage: defaultPassage, reading: result.value, message };
}

function displayPassage(passage: PassageReference, catalog: PassageCatalog) {
  const { book, chapter, verse, endChapter, endVerse } = passage;
  const name = bookName(book, catalog);
  const start = verse ? `:${verse}` : "";
  const end = endVerse ? `–${endChapter && endChapter !== chapter ? endChapter + ":" : ""}${endVerse}` : "";
  return `${name} ${chapter}${start}${end}`;
}

function passageSearch(search: string, edition: string, selections: readonly PassageReference[], mode: ReadingMode, returnEdition?: string) {
  const params = new URLSearchParams(search);
  params.set("edition", edition);
  params.delete("ref");
  for (const selection of selections) params.append("ref", readerLocation(selection));
  if (mode) params.set("mode", mode);
  else params.delete("mode");
  if (mode === splitViewMode && returnEdition && returnEdition !== edition) params.set("returnEdition", returnEdition);
  else params.delete("returnEdition");
  return "?" + params;
}

function ChapterButton({ direction, destination, onClick, labeled = false, marked = false }: {
  direction: "previous" | "next";
  destination?: string;
  onClick: () => void;
  labeled?: boolean;
  marked?: boolean;
}) {
  const label = (direction === "previous" ? "Previous" : "Next") + (marked ? " marked chapter" : " chapter");
  return (
    <button type="button" className={`reader__arrow reader__arrow--${direction}`} disabled={!destination}
      aria-label={destination ? `${label}, ${destination}` : label} onClick={onClick}>
      <NavigationIcon name="arrow-right" />{labeled && <span>{label}</span>}
    </button>
  );
}

type ReaderOverlay = { search: string; onChange: (search: string) => void };
type LoadedReader = {
  forKey: string;
  view: ReaderView | null;
  clearedChapter?: { search: string; view: ReaderView };
};

function verseRow(reading: HTMLElement | null, address: string) {
  return reading?.querySelector<HTMLElement>(`[data-verse-address="${CSS.escape(address)}"]`);
}

function ReaderSettings({ supported, highlighted, wordsOnly, split, onHighlight, onFilter, onClose }: {
  supported: boolean;
  highlighted: boolean;
  wordsOnly: boolean;
  split?: { active: boolean; onToggle?: () => void };
  onHighlight: (enabled: boolean) => void;
  onFilter: (enabled: boolean) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const availabilityId = `${titleId}-availability`;

  return <ReaderModal titleId={titleId} onClose={onClose}>
    <h2 id={titleId}>Reading settings</h2>
    <label className="reader-settings__option">
      <input type="checkbox" checked={supported && highlighted} disabled={!supported}
        aria-describedby={supported ? undefined : availabilityId}
        onChange={event => onHighlight(event.currentTarget.checked)} />
      Highlight words of Jesus
    </label>
    <label className="reader-settings__option">
      <input type="checkbox" checked={wordsOnly} disabled={!supported && !wordsOnly}
        aria-describedby={supported ? undefined : availabilityId}
        onChange={event => onFilter(event.currentTarget.checked)} />
      Show only words of Jesus
    </label>
    {!supported && <p className="reader-dialog__hint" id={availabilityId}>Red-letter reading is available in KJV and WEB.</p>}
    {split && <>
      <label className="reader-settings__option">
        <input type="checkbox" checked={split.active} disabled={!split.onToggle}
          aria-describedby={split.onToggle ? undefined : titleId + "-split-availability"} onChange={split.onToggle} />
        Split View
      </label>
      {!split.onToggle && <p className="reader-dialog__hint" id={titleId + "-split-availability"}>
        Open one New Testament chapter to use Split View.
      </p>}
    </>}
    <div className="reader-dialog__actions reader-settings__actions">
      <button type="button" onClick={onClose}>Done</button>
    </div>
  </ReaderModal>;
}

export default function BibleReader({ overlay, wordsOnly = false, pageTitle }: {
  overlay?: ReaderOverlay;
  wordsOnly?: boolean;
  pageTitle?: string;
}) {
  const { pathname, search: pageSearch, key, state } = useLocation();
  const search = overlay?.search ?? pageSearch;
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const preferredEdition = usePreviewEdition();
  const [retry, setRetry] = useState(0);
  const [redLetter, changeRedLetter] = useRedLetterPreference();
  const [loaded, setLoaded] = useState<LoadedReader>();
  const [dialog, setDialog] = useState<{ forKey: string; control: ReaderPanel } | null>(null);
  const [selection, setSelection] = useState<{ forKey: string; addresses: ReadonlySet<string>; anchor?: string }>();
  const [copyStatus, setCopyStatus] = useState<{ addresses: ReadonlySet<string>; message: string }>();
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const clearAnchor = useRef<{ search: string; address: string; top: number } | null>(null);
  const landingSearch = useRef<string | null>(null);
  const requestKey = JSON.stringify([key, preferredEdition, retry, wordsOnly]);
  const allowSplit = !overlay && !wordsOnly;
  const entryParams = new URLSearchParams(search);
  const resumeOnEntry = allowSplit && !["edition", "ref", "mode"].some(param => entryParams.has(param));

  useEffect(() => {
    let current = true;
    void loadReader(search, preferredEdition, wordsOnly, allowSplit, resumeOnEntry ? readReaderResume() : null).then(
      view => {
        if (!current) return;
        if (allowSplit && view.kind === "chapter" && !view.message && view.reading.chapter.verses.some(verse => verse.text)) {
          saveReaderResume(view.edition.id, view.passage);
          if (resumeOnEntry) {
            // Give this history entry a chapter of its own so Back restores it even after the saved position moves.
            const nextSearch = passageSearch(search, view.edition.id, [view.passage], null);
            landingSearch.current = nextSearch;
            void navigate({ pathname, search: nextSearch }, { replace: true, preventScrollReset: true, state });
            return;
          }
        }
        setLoaded({ forKey: requestKey, view });
      },
      () => { if (current) setLoaded({ forKey: requestKey, view: null }); },
    );
    return () => { current = false; };
  }, [search, preferredEdition, requestKey, wordsOnly, allowSplit, resumeOnEntry, navigate, pathname, state]);

  const clearedChapter = loaded?.clearedChapter;
  const view = loaded?.forKey === requestKey ? loaded.view
    : clearedChapter?.search === search ? clearedChapter.view : undefined;

  useEffect(() => {
    if (!view || loaded?.forKey !== requestKey) return;
    const landedFromTab = landingSearch.current === search;
    landingSearch.current = null;
    if (landedFromTab) return;
    const anchor = clearAnchor.current;
    clearAnchor.current = null;
    if (anchor?.search === search) {
      const row = verseRow(body.current, anchor.address);
      if (row) {
        (row.querySelector<HTMLButtonElement>(".reader__verse-number") ?? row).focus({ preventScroll: true });
        const scroller = row.closest(".citation-bible") ?? window;
        scroller.scrollBy({ top: row.getBoundingClientRect().top - anchor.top, behavior: "instant" });
        return;
      }
    }
    if (navigationType === "POP") {
      const position = takeContextualScroll(key);
      if (position !== undefined) {
        window.scrollTo({ top: position, behavior: "instant" });
        return;
      }
    }
    if (!new URLSearchParams(search).has("ref")) return;
    const target = body.current?.querySelector<HTMLElement>("[data-selected]") ?? heading.current;
    target?.focus({ preventScroll: true });
    const firstSplitVerse = view.kind === "split" && view.passage.verse === view.reading.rows[0]?.label;
    (firstSplitVerse ? heading.current : target)?.scrollIntoView({ block: "start" });
  }, [view, loaded?.forKey, requestKey, search, key, navigationType]);

  const loadingHeading = pageTitle && <PageHeading>{pageTitle}</PageHeading>;
  if (view === undefined) return <>
    {loadingHeading}
    <div className="reader__status" role="status">Loading the chapter…</div>
  </>;
  if (view === null) return <>
    {loadingHeading}
    <div className="reader__status" role="status">
      The Bible reading could not be loaded. <button type="button" onClick={() => setRetry(value => value + 1)}>Retry</button>
    </div>
  </>;

  const { edition, catalog, passage, message } = view;
  const split = view.kind === "split" ? view.reading : null;
  const supportsRedLetter = supportsWordsOfJesus(edition.id);
  const speech = view.kind === "speech" ? view : null;
  const speechChapters = speech?.indexedChapters;
  const multiple = view.kind === "selections" || (speech?.selections.length ?? 0) > 1;
  const chapterNavigation = view.kind === "chapter" || !!split || (!!speechChapters && !multiple);
  const chapter = { book: passage.book, chapter: passage.chapter };
  const comparePath = !overlay && view.kind === "chapter" && ["MAT", "MRK", "LUK", "JHN"].includes(chapter.book)
    ? parallelsPath + "?" + new URLSearchParams({ edition: edition.id, ref: readerLocation(passage) })
    : undefined;
  const currentSelection = selection?.forKey === requestKey ? selection : undefined;
  const selectedLabels = currentSelection?.addresses ?? (view.kind === "chapter" ? view.reading.selectedLabels : undefined);
  const selectionAnchor = currentSelection?.anchor ?? selectedLabels?.values().next().value;
  const speechEntries = speech?.entries.map(({ passage, result }) => ({
    passage, result, excerpts: result.ok ? result.value.flatMap(verse => {
      const spans = speechExcerpts(verse.verse);
      return spans.length ? [{ verse, spans, address: `${verse.book}.${verse.chapter}.${verse.verse.label}` }] : [];
    }) : [],
  })) ?? [];
  const selectedSpeech = wordsOnly && selectedLabels?.size
    ? selectedExcerptPassages(speechEntries.flatMap(entry => entry.excerpts.map(({ verse }) => verse)), selectedLabels) : [];
  const speechActionEntry = speechEntries.findIndex(entry => entry.excerpts.some(({ address }) => address === selectionAnchor));
  const visibleSelection = view.kind === "chapter" && selectedLabels?.size
    ? view.reading.chapter.verses.filter(verse => selectedLabels.has(`${chapter.book}.${chapter.chapter}.${verse.label}`)) : [];
  const copyableVerses = visibleSelection.filter(verse => !!verse.text);
  const canOpenConnections = !overlay && !wordsOnly;
  const showConnectionGutter = canOpenConnections && supportsConnectionGutter(edition.id, catalog.lookup.revision);
  const nativeConnections = showConnectionGutter && edition.id === connectionEdition;
  const connectionAnchor = parseConnectionReference(readerLocation(nativeConnections
    ? currentSelection && visibleSelection.length === 1 ? { ...chapter, verse: visibleSelection[0]!.label } : passage
    : chapter));
  const selectedPassages = !overlay && view.kind === "selections" && view.entries.every(({ result }) => result.ok && result.value.length)
    ? view.entries.flatMap(({ result }) => result.ok ? result.value : []) : [];
  const selectedVerse = visibleSelection.length === 1 ? copyableVerses[0] : undefined;
  const interlinearReference = !overlay && supportsInterlinearBook(chapter.book) && selectedLabels?.size === 1
    && (!passage.endVerse || currentSelection) && selectedVerse?.covers.length === 1 && selectedVerse.covers[0] === selectedVerse.label
    ? [chapter.book, chapter.chapter, selectedVerse.label].join(".") : null;
  const previous = view.kind === "chapter" || split ? adjacentChapter(catalog, chapter, -1)
    : speechChapters && !multiple ? adjacentSpeechChapter(speechChapters, catalog.bookOrder, chapter, -1) : null;
  const next = view.kind === "chapter" || split ? adjacentChapter(catalog, chapter, 1)
    : speechChapters && !multiple ? adjacentSpeechChapter(speechChapters, catalog.bookOrder, chapter, 1) : null;
  const previousLabel = previous ? displayPassage(previous, catalog) : undefined;
  const nextLabel = next ? displayPassage(next, catalog) : undefined;
  const label = multiple ? "Selected passages" : displayPassage(speech ? passage : chapter, catalog);
  const labels = view.kind === "chapter" ? view.reading.chapter.verses.map(verse => verse.label)
    : view.kind === "split" ? view.reading.rows.map(row => row.label)
    : view.entries.flatMap(({ result }) => result.ok ? result.value.map(({ verse }) => verse.label) : []);
  const longestVerseLabel = labels.reduce((length, verse) => Math.max(length, verse.length), 0);
  const readingStyle = { "--reader-verse-label-length": longestVerseLabel } as CSSProperties;
  const control = dialog?.forKey === requestKey ? dialog.control : null;
  const showDialog = (newControl: ReaderPanel) => setDialog({ forKey: requestKey, control: newControl });
  const closeDialog = () => setDialog(null);
  const requests = speech ? speech.selections : view.kind === "selections" ? view.entries.map(entry => entry.passage) : [passage];
  const pickerCatalog = control?.kind === "chapter" && speechChapters ? speechChapterCatalog(catalog, speechChapters) : catalog;
  const pickerPassage = control?.kind === "chapter" && speechChapters
    && !pickerCatalog.books[chapter.book]?.chapters.some(({ number }) => String(number) === chapter.chapter)
    ? speechChapters[0] ?? chapter : passage;
  const verseProps = {
    bookNames: catalog.bookNames,
    language: edition.language,
    direction: edition.direction === "rtl" ? "rtl" as const : "ltr" as const,
    redLetter: supportsRedLetter && redLetter,
    notesInMargin: true,
    followCrossReference: (selection: PassageReference) => showDialog({ kind: "search", input: displayPassage(selection, catalog) }),
    connectionLink: showConnectionGutter ? (address: string, covered: readonly string[]) => {
      const target = connectionForVerse(address, covered, edition.id);
      return target ?
        <ContextualLink to={connectionsPath + connectionSearch(target.passage, target.sameNumber ? edition.id : undefined)} returnLabel="Reader"
          className="reader__connection-link" aria-label={`Testament Connections for verse ${address.split(".").at(-1)}`}>
          <NavigationIcon name="connections" />
        </ContextualLink> : null;
    } : undefined,
  };

  function openPassages(nextEdition: string, selections: readonly PassageReference[], clearFrom?: string,
    mode: ReadingMode = split ? splitViewMode : speech && !wordsOnly ? wordsOfJesusMode : null) {
    setDialog(null);
    const nextSearch = passageSearch(search, nextEdition, selections, mode, split?.returnEdition);
    if (nextSearch === search) return;
    if (clearFrom && view?.kind === "chapter") {
      const row = verseRow(body.current, clearFrom);
      if (row) clearAnchor.current = { search: nextSearch, address: clearFrom, top: row.getBoundingClientRect().top };
      // Keep the current chapter mounted while the URL drops the verse selection.
      setLoaded({
        forKey: requestKey,
        view,
        clearedChapter: { search: nextSearch, view: { ...view, passage: chapter, reading: { chapter: view.reading.chapter } } },
      });
    }
    if (overlay) overlay.onChange(nextSearch);
    else void navigate({ pathname, search: nextSearch }, { replace: !!clearFrom, preventScrollReset: true, state });
  }

  const previousChapter = () => { if (previous) openPassages(edition.id, [previous]); };
  const nextChapter = () => { if (next) openPassages(edition.id, [next]); };
  const canOpenSplit = allowSplit && !multiple && supportsSplitViewBook(chapter.book);

  function toggleSplitView() {
    if (split) {
      openPassages(split.exit.edition, [split.exit.passage], undefined, null);
    } else if (canOpenSplit) {
      const verse = selectedVerse?.covers.length === 1 ? selectedVerse.label : currentSelection ? undefined : passage.verse;
      openPassages(edition.id, [{ ...chapter, verse }], undefined, splitViewMode);
    }
  }

  function contextLink(selection: PassageReference, title: string) {
    const contextSearch = passageSearch(search, edition.id, [selection], null);
    if (wordsOnly) return <ContextualLink className="reader__context-link" to={readerPath + contextSearch}
      aria-label={`Read ${title} in context`}>Read in context</ContextualLink>;
    return <Link className="reader__context-link" to={{ pathname: readerPath, search: contextSearch }}
      state={state} preventScrollReset aria-label={`Read ${title} in context`}
      onClick={event => {
        if (overlay && isPlainLinkClick(event)) {
          event.preventDefault();
          openPassages(edition.id, [selection], undefined, null);
        }
      }}>Read in context</Link>;
  }

  function clearSelection(address: string) {
    verseRow(body.current, address)?.querySelector<HTMLButtonElement>(".reader__verse-number")
      ?.focus({ preventScroll: true });
    setSelection({ forKey: requestKey, addresses: new Set() });
    if (view?.kind === "chapter" && passage.verse) openPassages(edition.id, [chapter], address);
  }

  function toggleSelection(address: string) {
    const addresses = new Set(selectedLabels);
    if (addresses.has(address)) addresses.delete(address);
    else addresses.add(address);
    if (!addresses.size) {
      clearSelection(address);
      return;
    }
    const anchor = addresses.has(address) ? address : [...addresses].at(-1);
    setSelection({ forKey: requestKey, addresses, anchor });
  }

  async function copySelection() {
    if (!selectedLabels || !copyableVerses.length) return;
    const name = bookName(chapter.book, catalog);
    const text = copyableVerses.map(({ label, text }) =>
      `${text}\n— ${name} ${chapter.chapter}:${label} (${edition.id.toUpperCase()})`).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus({ addresses: selectedLabels, message: "Copied" });
    } catch {
      setCopyStatus({ addresses: selectedLabels, message: "Couldn’t copy" });
    }
  }

  function sharePassages(selections: readonly PassageReference[]) {
    if (!selections.length) return null;
    const path = (wordsOnly ? redLetterPath : readerPath) + passageSearch("", edition.id, selections, null);
    const references = selections.map(selection => displayPassage(selection, catalog)).join("; ");
    return <ShareLinkButton key={path} path={path} title={`${references} (${edition.id.toUpperCase()})`} />;
  }

  return <>
    {pageTitle && <PageHeading share={{
      path: (wordsOnly ? redLetterPath : readerPath)
        + passageSearch("", edition.id, [chapter], split ? splitViewMode : speech && !wordsOnly ? wordsOfJesusMode : null),
      title: `${displayPassage(chapter, catalog)} (${edition.id.toUpperCase()}) · ${pageTitle}`,
      label: "Share chapter",
    }}>{pageTitle}</PageHeading>}
    <div className="reader">
      <div className="reader__toolbar" role="group" aria-label="Reader controls">
        {(view.kind === "chapter" || split || speechChapters) && <>
          <button type="button" className="reader__passage" aria-haspopup="dialog" onClick={() => showDialog({ kind: "chapter" })}>
            <span>{multiple ? "Choose chapter" : label}</span><NavigationIcon name="chevron" />
          </button>
          {split ? <button type="button" onClick={toggleSplitView} aria-label="Exit Split View">Single view</button>
          : <button type="button" aria-haspopup="dialog" aria-label={`Change Bible edition, ${edition.id.toUpperCase()} selected`}
            onClick={() => showDialog({ kind: "edition" })}>
            {edition.id.toUpperCase()}<NavigationIcon name="chevron" />
          </button>}
        </>}
        {(!speech || speechChapters) && <button type="button" className="reader__search" aria-haspopup="dialog" aria-label="Search by reference"
          onClick={() => showDialog({ kind: "search", input: multiple
            ? requests.map(entry => displayPassage(entry, catalog)).join("; ") : undefined })}>
          <NavigationIcon name="search" /><span>Search</span>
        </button>}
        {!wordsOnly && <button type="button" className="reader__settings" aria-haspopup="dialog" aria-label="Reading settings"
          title="Reading settings" onClick={() => showDialog({ kind: "settings" })}>
          <NavigationIcon name="settings" />
        </button>}
      </div>
      {message && <p className="reader__message" role="status">{message}</p>}
      <div className={split ? "reader__reading reader__reading--split" : "reader__reading"} ref={body} style={readingStyle}>
        <header className={chapterNavigation ? "reader__heading" : "reader__heading reader__heading--selections"}>
          {chapterNavigation && <ChapterButton direction="previous" destination={previousLabel} onClick={previousChapter} marked={!!speech} />}
          <div>
            <h2 ref={heading} tabIndex={-1}>{label}</h2>
            <p>{split ? "Split View" : edition.label}{speech && " · Words of Jesus only"}</p>
            {comparePath && <p><ContextualLink to={comparePath} returnLabel="Reader">{parallelGospelsName}</ContextualLink></p>}
            {canOpenConnections && <p><ContextualLink to={connectionsPath + (connectionAnchor ? connectionSearch(connectionAnchor) : "")}
              returnLabel="Reader">Testament Connections</ContextualLink></p>}
            {!!selectedPassages.length && <div className="reader__selection-actions reader__selection-actions--passages">
              {sharePassages(requests)}
              <button type="button" aria-haspopup="dialog" onClick={() => showDialog({ kind: "external-study", verses: selectedPassages })}>Open in</button>
            </div>}
          </div>
          {chapterNavigation && <ChapterButton direction="next" destination={nextLabel} onClick={nextChapter} marked={!!speech} />}
        </header>

        {split && <SplitViewReading key={readerLocation(chapter)} reading={split} redLetter={redLetter}
          followCrossReference={verseProps.followCrossReference} />}
        {view.kind === "chapter" || view.kind === "split" ? <>
          {view.kind === "chapter" && (view.reading.chapter.verses.length ? (
            <PassageVerses {...verseProps}
              verses={view.reading.chapter.verses.map(verse => ({ book: chapter.book, chapter: Number(chapter.chapter), verse }))}
              selectedLabels={selectedLabels}
              onToggleSelection={toggleSelection}
              selectionActions={selectionAnchor ? {
                address: selectionAnchor,
                content: <div className="reader__selection-actions" role="group" aria-label="Verse selection">
                  <button type="button" disabled={!copyableVerses.length} onClick={() => void copySelection()}>Copy</button>
                  {!overlay && !!copyableVerses.length && sharePassages(currentSelection
                    ? selectedChapterPassages(view.reading.chapter, currentSelection.addresses) : [passage])}
                  {!overlay && !!copyableVerses.length && <button type="button" aria-haspopup="dialog"
                    onClick={() => showDialog({ kind: "external-study", verses: visibleSelection.map(verse => ({
                      book: chapter.book, chapter: Number(chapter.chapter), verse,
                    })) })}>Open in</button>}
                  {interlinearReference && <button type="button" aria-haspopup="dialog"
                    onClick={() => showDialog({ kind: "interlinear", reference: interlinearReference })}>Interlinear</button>}
                  <button type="button" onClick={() => clearSelection(selectionAnchor)}>Clear selection</button>
                  <span role="status">{copyStatus && copyStatus.addresses === selectedLabels ? copyStatus.message : ""}</span>
                </div>,
              } : undefined} />
          ) : <p role="status">There is no verse text in this chapter of the selected edition.</p>)}
          <nav className="reader__chapter-nav" aria-label="Chapter navigation">
            <ChapterButton labeled direction="previous" destination={previousLabel} onClick={previousChapter} />
            <ChapterButton labeled direction="next" destination={nextLabel} onClick={nextChapter} />
          </nav>
        </> : view.kind === "speech" ? <>
          {!speechChapters && <div className="reader__speech-unavailable">
            <p>Words of Jesus is available in KJV and WEB.</p>
            <div className="reader-dialog__actions">
              <button type="button" onClick={() => openPassages("kjv", [chapter])}>Use KJV</button>
              <button type="button" onClick={() => openPassages("web", [chapter])}>Use WEB</button>
            </div>
          </div>}
          {speechEntries.map(({ passage: selection, result, excerpts }, index) => {
            const title = displayPassage(selection, catalog);
            return <section className="reader__selection" key={`${readerLocation(selection)}-${index}`}>
              {multiple && <h3>{title}</h3>}
              {excerpts.length ? excerpts.map(({ verse, address, spans }) => {
                const location = { book: verse.book, chapter: String(verse.chapter), verse: verse.verse.label };
                const reference = displayPassage(location, catalog);
                const selected = selectedLabels?.has(address);
                return <div className="reader__speech-verse" data-verse-address={address} data-selected={selected || undefined} key={address}>
                  <header>
                    {wordsOnly ? <button type="button" className="reader__verse-number" aria-pressed={!!selected}
                      onClick={() => toggleSelection(address)}>{reference}</button> : <span>{reference}</span>}
                    {contextLink(location, reference)}
                  </header>
                  {spans.map((span, part) => <p className="passage-picker__red-letter" lang={edition.language} key={part}
                    data-selectable={wordsOnly || undefined} onClick={wordsOnly
                      ? event => selectVerseText(event, address, toggleSelection) : undefined}>{span}</p>)}
                  {index === speechActionEntry && address === selectionAnchor && !!selectedSpeech.length &&
                    <div className="reader__selection-actions reader__selection-actions--passages" role="group" aria-label="Verse selection">
                      {sharePassages(selectedSpeech)}
                      <button type="button" onClick={() => clearSelection(address)}>Clear selection</button>
                    </div>}
                </div>;
              }) : <>
                <p>{!result.ok && result.status !== "unavailable-text" ? readerError(result.status)
                  : "This edition has no marked words of Jesus in this passage."}</p>
                {contextLink(selection, title)}
              </>}
            </section>;
          })}
          {chapterNavigation && <nav className="reader__chapter-nav" aria-label="Marked chapter navigation">
            <ChapterButton labeled marked direction="previous" destination={previousLabel} onClick={previousChapter} />
            <ChapterButton labeled marked direction="next" destination={nextLabel} onClick={nextChapter} />
          </nav>}
        </> : view.entries.map(({ passage: selection, result }, index) => (
          <section className="reader__selection" key={`${readerLocation(selection)}-${index}`}>
            <h3>{displayPassage(selection, catalog)}</h3>
            {result.ok && result.value.length ? <PassageVerses {...verseProps} verses={result.value} />
              : <p>{result.ok ? "There is no verse text for this reference." : readerError(result.status)}</p>}
          </section>
        ))}
      </div>
      {control?.kind === "settings" ? <ReaderSettings supported={supportsRedLetter} highlighted={redLetter}
        wordsOnly={!!speech} onHighlight={changeRedLetter} split={allowSplit
          ? { active: !!split, onToggle: split || canOpenSplit ? toggleSplitView : undefined } : undefined}
        onFilter={enabled => openPassages(edition.id, requests, undefined, enabled ? wordsOfJesusMode : null)} onClose={closeDialog} />
        : control?.kind === "interlinear" ? <InterlinearDialog key={control.reference} catalog={catalog}
          reference={control.reference} onClose={closeDialog} />
        : control?.kind === "external-study" ? <ExternalStudyDialog catalog={catalog} verses={control.verses} onClose={closeDialog} />
        : control && <ReaderDialog control={control} catalog={pickerCatalog}
        passage={control.kind === "edition" && currentSelection && view.kind === "chapter" ? chapter : pickerPassage} edition={edition.id}
        editions={wordsOnly ? speechEditions : undefined} singleChapter={!!split} onClose={closeDialog} onOpen={openPassages} />}
    </div>
    <p className="reader__credits">
      {split ? <><ContextualLink to={credits + "#kjv"} returnLabel="Reader">KJV source</ContextualLink>
        {" · "}<ContextualLink to={credits + "#grctr"} returnLabel="Reader">Greek TR source</ContextualLink></>
        : overlay
        ? <a href={credits + "#" + edition.id} target="_blank" rel="noopener noreferrer">Sources and Attributions ↗</a>
        : <ContextualLink to={credits + "#" + edition.id} returnLabel={wordsOnly ? undefined : "Reader"}>Sources and Attributions</ContextualLink>}
    </p>
  </>;
}
