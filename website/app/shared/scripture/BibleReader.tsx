import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router";
import { ContextualLink, isPlainLinkClick, takeContextualScroll } from "../ContextualLink";
import { ModalCloseButton } from "../ModalDialog";
import { NavigationIcon } from "../NavigationIcon";
import { PageHeading } from "../PageHeading";
import { ShareLinkButton } from "../ShareLinkButton";
import { currentSiteMap, parallelGospelsName } from "../site-map/current";
import { requireDestinationUrl } from "../site-map/projection";
import { favoriteChapterIndex, favoriteVersesEdition, favoriteVersesMode, type FavoriteChapter } from "./favorite-verse-chapters";
import { bookName, chapterPickerCatalog, displayPassage, type PassageCatalog } from "./PassageBookOptions";
import { ExternalStudyDialog } from "./ExternalStudyDialog";
import type { SelectedStudyVerse } from "./external-study-links";
import { PassageVerses, type PassageVerse } from "./PassageVerses";
import { InterlinearDialog } from "./InterlinearDialog";
import { WordStudyDialog } from "./WordStudyDialog";
import { supportsInterlinearBook } from "./interlinear-preview";
import { ReaderDialog, ReaderModal, type ReaderControl } from "./ReaderDialog";
import { ChapterButton } from "./ReaderChapterButton";
import { getFavoriteVerseCollection, getPreviewEdition, getSpeechChapterIndex, previewEditions, usePreviewEdition } from "./preview";
import type { PassageReference } from "./preview-references";
import {
  adjacentChapter, chapterAddress, defaultReaderPassage, parseReaderLocation, readerError, readerLocation,
  readReaderChapter, readReaderPassages, readReaderResume, saveReaderResume, selectedChapterPassages, selectedExcerptPassages,
  type ReaderChapter, type ReaderPassage, type ReaderResume,
} from "./reader-location";
import { useRedLetterPreference } from "./red-letter-preference";
import { SplitViewReading } from "./SplitViewReading";
import { readSplitView, splitViewMode, supportsSplitViewBook, type SplitReading } from "./split-view-readings";
import { adjacentSpeechChapter, speechExcerpts, supportsWordsOfJesus, verifiedSpeechChapters, wordsOfJesusMode } from "./words-of-jesus";
import { connectionEdition, connectionForVerse, connectionSearch, parseConnectionReference, supportsConnectionGutter } from "./testament-connections-model";
import { scriptureQueryParam, withoutScriptureSearch } from "./ScriptureSearchResults";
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
  | { kind: "favorites"; chapters: readonly FavoriteChapter[]; index: number; entries: readonly ReaderPassage[] }
);

const credits = requireDestinationUrl(currentSiteMap, "sources-and-attributions");
const readerPath = requireDestinationUrl(currentSiteMap, "immersive-bible");
const redLetterPath = requireDestinationUrl(currentSiteMap, "red-letter-bible");
const favoritesPath = requireDestinationUrl(currentSiteMap, "favorite-verses");
const parallelsPath = requireDestinationUrl(currentSiteMap, "parallel-gospel");
const connectionsPath = requireDestinationUrl(currentSiteMap, "testament-connections");
const speechEditions = previewEditions.filter(edition => supportsWordsOfJesus(edition.id));
type ReaderPanel = ReaderControl | { kind: "settings" } | { kind: "interlinear"; reference: string }
  | { kind: "word-study"; selection: PassageVerse }
  | { kind: "external-study"; verses: readonly SelectedStudyVerse[] };
type ReadingMode = typeof splitViewMode | typeof wordsOfJesusMode | typeof favoriteVersesMode | null;
type StandaloneReading = typeof wordsOfJesusMode | typeof favoriteVersesMode;

async function loadFavoriteReader(ref: string | null, standalone: boolean): Promise<ReaderView> {
  const { catalog, chapters } = await getFavoriteVerseCollection();
  const edition = previewEditions.find(item => item.id === favoriteVersesEdition);
  const requested = ref === null ? null : parseReaderLocation(ref);
  const index = standalone ? Math.max(0, chapters.findIndex(({ passage }) => chapterAddress(passage) === ref))
    : favoriteChapterIndex(chapters, catalog.bookOrder, requested);
  const selected = chapters[index];
  if (!edition || !selected) throw new Error("No Favorite Verses are available");
  const { passage, selections } = selected;
  const entries = await readReaderPassages(catalog, selections);
  const message = ref !== null && (!requested || chapterAddress(requested) !== chapterAddress(passage))
    ? `Showing ${displayPassage(passage, catalog)}, a chapter with Favorite Verses.` : undefined;
  return { kind: "favorites", edition, catalog, passage, chapters, index, entries, message };
}

function favoriteChapterSearch(passage: PassageReference) {
  return "?" + new URLSearchParams({ ref: chapterAddress(passage) });
}

async function loadReader(
  search: string, preferredEdition: string, standalone: StandaloneReading | undefined, allowSplit: boolean, resume: ReaderResume | null,
): Promise<ReaderView> {
  const params = new URLSearchParams(search);
  if (standalone === favoriteVersesMode || (allowSplit && params.get("mode") === favoriteVersesMode)) {
    return loadFavoriteReader(params.get("ref"), standalone === favoriteVersesMode);
  }
  const wordsOnly = standalone === wordsOfJesusMode;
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

type ReaderOverlay = { search: string; onChange: (search: string) => void };
type LoadedReader = {
  forKey: string;
  view: ReaderView | null;
  clearedChapter?: { search: string; view: ReaderView };
};

function verseRow(reading: HTMLElement | null, address: string, entry?: number) {
  const row = `[data-verse-address="${CSS.escape(address)}"]`;
  return (entry === undefined ? null : reading?.querySelector<HTMLElement>(`[data-selection-entry="${entry}"] ${row}`))
    ?? reading?.querySelector<HTMLElement>(row);
}

function ReaderSettings({ supported, highlighted, wordsOnly, favoriteFilter, split, onHighlight, onFilter, onClose }: {
  supported: boolean;
  highlighted: boolean;
  wordsOnly: boolean;
  favoriteFilter?: { active: boolean; onToggle: (enabled: boolean) => void };
  split?: { active: boolean; onToggle?: () => void };
  onHighlight: (enabled: boolean) => void;
  onFilter: (enabled: boolean) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const availabilityId = `${titleId}-availability`;

  return <ReaderModal titleId={titleId} onClose={onClose}>
    <div className="modal-heading">
      <h2 id={titleId}>Reading settings</h2>
      <ModalCloseButton label="Close reading settings" onClose={onClose} />
    </div>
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
    {favoriteFilter && <label className="reader-settings__option">
      <input type="checkbox" checked={favoriteFilter.active} onChange={event => favoriteFilter.onToggle(event.currentTarget.checked)} />
      Show only Favorite Verses (KJV)
    </label>}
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
  </ReaderModal>;
}

export function ImmersiveBibleReader() {
  return <BibleReader pageTitle="Immersive Bible" />;
}

export default function BibleReader({ overlay, standalone, pageTitle }: {
  overlay?: ReaderOverlay;
  standalone?: StandaloneReading;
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
  const [selection, setSelection] = useState<{ forKey: string; addresses: ReadonlySet<string>; anchor?: string; entry?: number }>();
  const [copyStatus, setCopyStatus] = useState<{ addresses: ReadonlySet<string>; message: string }>();
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const clearAnchor = useRef<{ search: string; address: string; top: number } | null>(null);
  const landingSearch = useRef<string | null>(null);
  const requestKey = JSON.stringify([key, preferredEdition, retry, standalone]);
  const wordsOnly = standalone === wordsOfJesusMode;
  const favoriteOnly = standalone === favoriteVersesMode;
  const allowSplit = !overlay && !standalone;
  const entryParams = new URLSearchParams(search);
  const linkedQuery = allowSplit ? entryParams.get(scriptureQueryParam) : null;
  const linkedSearch: ReaderControl | null = linkedQuery === null ? null : {
    kind: "search", wording: { query: linkedQuery.trim(), page: Number(entryParams.get("page")) },
  };
  const searchResultsReturn: unknown = state?.searchResultsReturn;
  const searchResultsParent = allowSplit && typeof searchResultsReturn === "string" && searchResultsReturn.startsWith(pathname + "?")
    ? { to: searchResultsReturn, title: "search results" } : undefined;
  const resumeOnEntry = allowSplit && !["edition", "ref", "mode"].some(param => entryParams.has(param));

  useEffect(() => {
    let current = true;
    void loadReader(search, preferredEdition, standalone, allowSplit, resumeOnEntry ? readReaderResume() : null).then(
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
  }, [search, preferredEdition, requestKey, standalone, allowSplit, resumeOnEntry, navigate, pathname, state]);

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
    if (favoriteOnly || !new URLSearchParams(search).has("ref")) return;
    const target = body.current?.querySelector<HTMLElement>("[data-selected]") ?? heading.current;
    target?.focus({ preventScroll: true });
    const firstSplitVerse = view.kind === "split" && view.passage.verse === view.reading.rows[0]?.label;
    (firstSplitVerse ? heading.current : target)?.scrollIntoView({ block: "start" });
  }, [view, loaded?.forKey, requestKey, search, key, navigationType, favoriteOnly]);

  const loadingHeading = pageTitle && <PageHeading parent={searchResultsParent}>{pageTitle}</PageHeading>;
  if (view === undefined) return <>
    {loadingHeading}
    <div className="reader__status" role="status">{favoriteOnly ? "Loading favorite verses…" : "Loading the chapter…"}</div>
  </>;
  if (view === null) return <>
    {loadingHeading}
    <div className="reader__status" role="status">
      {favoriteOnly ? "The favorite verses couldn’t be loaded." : "The Bible reading could not be loaded."}{" "}
      <button type="button" onClick={() => setRetry(value => value + 1)}>Retry</button>
    </div>
  </>;

  const { edition, catalog, passage, message } = view;
  const split = view.kind === "split" ? view.reading : null;
  const supportsRedLetter = supportsWordsOfJesus(edition.id);
  const speech = view.kind === "speech" ? view : null;
  const favorites = view.kind === "favorites" ? view : null;
  const readingMode = split ? splitViewMode : favorites ? favoriteVersesMode : speech && !wordsOnly ? wordsOfJesusMode : null;
  const speechChapters = speech?.indexedChapters;
  const indexedChapters = favorites ? favorites.chapters.map(({ passage }) => passage) : speechChapters;
  const multiple = view.kind === "selections" || (speech?.selections.length ?? 0) > 1;
  const chapterNavigation = view.kind === "chapter" || !!split || !!favorites || (!!speechChapters && !multiple);
  const chapter = { book: passage.book, chapter: passage.chapter };
  const comparePath = !overlay && view.kind === "chapter" && ["MAT", "MRK", "LUK", "JHN"].includes(chapter.book)
    ? parallelsPath + "?" + new URLSearchParams({ edition: edition.id, ref: readerLocation(passage) })
    : undefined;
  const currentSelection = selection?.forKey === requestKey ? selection : undefined;
  const selectedLabels = currentSelection?.addresses ?? (view.kind === "chapter" ? view.reading.selectedLabels : undefined);
  const selectionAnchor = currentSelection?.anchor ?? selectedLabels?.values().next().value;
  const excerptEntries = (speech ?? favorites)?.entries.map(({ passage, result }) => ({
    passage, result, verses: !result.ok ? [] : speech ? result.value.flatMap(row => {
      const redLetterExcerpts = speechExcerpts(row.verse);
      return redLetterExcerpts.length ? [{ ...row, redLetterExcerpts }] : [];
    }) : result.value,
  })) ?? [];
  const excerptActionEntry = currentSelection?.entry ?? excerptEntries.findIndex(({ verses }) =>
    verses.some(({ book, chapter, verse }) => `${book}.${chapter}.${verse.label}` === selectionAnchor));
  const chapterVerses = view.kind === "chapter"
    ? view.reading.chapter.verses.map(verse => ({ book: chapter.book, chapter: Number(chapter.chapter), verse })) : [];
  const selectedRows = new Map<string, PassageVerse>();
  if (selectedLabels?.size) {
    const readableVerses = speech || favorites ? excerptEntries.flatMap(({ verses }) => verses) : chapterVerses;
    for (const row of readableVerses) {
      const address = `${row.book}.${row.chapter}.${row.verse.label}`;
      if (selectedLabels.has(address)) selectedRows.set(address, row);
    }
  }
  const visibleSelection = [...selectedRows.values()];
  const copyableVerses = [...selectedRows].filter(([, row]) => !!row.verse.text);
  const selectedVerse = selectedLabels?.size === 1 && copyableVerses.length === 1 ? copyableVerses[0]?.[1] : undefined;
  const selectionPassages = !selectedLabels?.size ? [] : view.kind === "chapter"
    ? currentSelection ? selectedChapterPassages(view.reading.chapter, selectedLabels) : [passage]
    : selectedExcerptPassages(visibleSelection, selectedLabels);
  const canOpenConnections = !overlay && !standalone;
  const showConnectionGutter = canOpenConnections && supportsConnectionGutter(edition.id, catalog.lookup.revision);
  const nativeConnections = showConnectionGutter && edition.id === connectionEdition;
  const connectionAnchor = parseConnectionReference(readerLocation(nativeConnections
    ? currentSelection && visibleSelection.length === 1
      ? { book: visibleSelection[0]!.book, chapter: String(visibleSelection[0]!.chapter), verse: visibleSelection[0]!.verse.label } : passage
    : chapter));
  const selectedPassages = !overlay && view.kind === "selections" && view.entries.every(({ result }) => result.ok && result.value.length)
    ? view.entries.flatMap(({ result }) => result.ok ? result.value : []) : [];
  const studyVerse = !overlay && selectedVerse && (!passage.endVerse || currentSelection)
    && selectedVerse.verse.covers.length === 1 && selectedVerse.verse.covers[0] === selectedVerse.verse.label ? selectedVerse : null;
  const interlinearReference = studyVerse && supportsInterlinearBook(studyVerse.book)
    ? [studyVerse.book, studyVerse.chapter, studyVerse.verse.label].join(".") : null;
  const wordStudySelection = !standalone && catalog.getWordLinks ? studyVerse : null;
  const previous = favorites ? favorites.chapters[favorites.index - 1]?.passage : view.kind === "chapter" || split ? adjacentChapter(catalog, chapter, -1)
    : speechChapters && !multiple ? adjacentSpeechChapter(speechChapters, catalog.bookOrder, chapter, -1) : null;
  const next = favorites ? favorites.chapters[favorites.index + 1]?.passage : view.kind === "chapter" || split ? adjacentChapter(catalog, chapter, 1)
    : speechChapters && !multiple ? adjacentSpeechChapter(speechChapters, catalog.bookOrder, chapter, 1) : null;
  const previousLabel = previous ? displayPassage(previous, catalog) : undefined;
  const nextLabel = next ? displayPassage(next, catalog) : undefined;
  const label = multiple ? "Selected passages" : displayPassage(speech ? passage : chapter, catalog);
  const labels = view.kind === "chapter" ? view.reading.chapter.verses.map(verse => verse.label)
    : view.kind === "split" ? view.reading.rows.map(row => row.label)
    : view.entries.flatMap(({ result }) => result.ok ? result.value.map(({ verse }) => verse.label) : []);
  const longestVerseLabel = labels.reduce((length, verse) => Math.max(length, verse.length), 0);
  const readingStyle = { "--reader-verse-label-length": longestVerseLabel } as CSSProperties;
  const control = dialog?.forKey === requestKey ? dialog.control : linkedSearch;
  const showDialog = (newControl: ReaderPanel) => setDialog({ forKey: requestKey, control: newControl });
  const closeDialog = () => {
    setDialog(null);
    if (linkedSearch) {
      void navigate({ pathname, search: withoutScriptureSearch(search) }, { replace: true, preventScrollReset: true, state });
    }
  };
  const requests = speech ? speech.selections : view.kind === "selections" ? view.entries.map(entry => entry.passage) : [passage];
  const pickerCatalog = control?.kind === "chapter" && indexedChapters ? chapterPickerCatalog(catalog, indexedChapters) : catalog;
  const pickerPassage = control?.kind === "chapter" && indexedChapters
    && !pickerCatalog.books[chapter.book]?.chapters.some(({ number }) => String(number) === chapter.chapter)
    ? indexedChapters[0] ?? chapter : passage;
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
    mode: ReadingMode = readingMode) {
    setDialog(null);
    const nextSearch = favoriteOnly && selections[0] ? favoriteChapterSearch(selections[0])
      : passageSearch(allowSplit ? withoutScriptureSearch(search) : search, nextEdition, selections, mode, split?.returnEdition);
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
    else void navigate({ pathname, search: nextSearch }, { replace: !!clearFrom, preventScrollReset: !favoriteOnly, state });
  }

  const previousChapter = () => { if (previous) openPassages(edition.id, [previous]); };
  const nextChapter = () => { if (next) openPassages(edition.id, [next]); };
  const canOpenSplit = allowSplit && !multiple && supportsSplitViewBook(chapter.book);

  function toggleSplitView() {
    if (split) {
      openPassages(split.exit.edition, [split.exit.passage], undefined, null);
    } else if (canOpenSplit) {
      const sameChapter = selectedVerse?.book === chapter.book && String(selectedVerse.chapter) === chapter.chapter;
      const verse = sameChapter && selectedVerse.verse.covers.length === 1
        ? selectedVerse.verse.label : currentSelection ? undefined : passage.verse;
      openPassages(edition.id, [{ ...chapter, verse }], undefined, splitViewMode);
    }
  }

  function setFavoriteFilter(enabled: boolean) {
    setDialog(null);
    const nextState = { ...state };
    let nextSearch: string;
    if (enabled) {
      nextState.favoriteVersesOrigin = passageSearch("", edition.id, requests, readingMode, split?.returnEdition);
      nextSearch = passageSearch("", favoriteVersesEdition, [chapter], favoriteVersesMode);
    } else {
      nextSearch = typeof nextState.favoriteVersesOrigin === "string"
        ? nextState.favoriteVersesOrigin : passageSearch("", edition.id, [chapter], null);
      delete nextState.favoriteVersesOrigin;
    }
    void navigate({ pathname, search: nextSearch }, { preventScrollReset: true, state: nextState });
  }

  function contextLink(selections: readonly PassageReference[]) {
    const contextSearch = passageSearch(search, edition.id, selections, null);
    const title = selections.map(selection => displayPassage(selection, catalog)).join("; ");
    if (standalone) return <ContextualLink className="reader__context-link" to={readerPath + contextSearch}
      aria-label={`Read ${title} in context`}>Read in context</ContextualLink>;
    return <Link className="reader__context-link" to={{ pathname: readerPath, search: contextSearch }}
      state={state} preventScrollReset aria-label={`Read ${title} in context`}
      onClick={event => {
        if (overlay && isPlainLinkClick(event)) {
          event.preventDefault();
          openPassages(edition.id, selections, undefined, null);
        }
      }}>Read in context</Link>;
  }

  function clearSelection(address: string, entry?: number) {
    verseRow(body.current, address, entry)?.querySelector<HTMLButtonElement>(".reader__verse-number")
      ?.focus({ preventScroll: true });
    setSelection({ forKey: requestKey, addresses: new Set() });
    if (view?.kind === "chapter" && passage.verse) openPassages(edition.id, [chapter], address);
  }

  function toggleSelection(address: string, entry?: number) {
    const addresses = new Set(selectedLabels);
    if (addresses.has(address)) addresses.delete(address);
    else addresses.add(address);
    if (!addresses.size) {
      clearSelection(address, entry);
      return;
    }
    const anchor = addresses.has(address) ? address : [...addresses].at(-1);
    setSelection({ forKey: requestKey, addresses, anchor, entry: anchor === address ? entry : undefined });
  }

  async function copySelection() {
    if (!selectedLabels || !copyableVerses.length) return;
    const text = copyableVerses.map(([, { book, chapter, verse, redLetterExcerpts }]) =>
      `${redLetterExcerpts?.join("\n") ?? verse.text}\n— ${bookName(book, catalog)} ${chapter}:${verse.label} (${edition.id.toUpperCase()})`).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus({ addresses: selectedLabels, message: "Copied" });
    } catch {
      setCopyStatus({ addresses: selectedLabels, message: "Couldn’t copy" });
    }
  }

  function sharePassages(selections: readonly PassageReference[], mode: ReadingMode = null) {
    if (!selections.length) return null;
    const path = (wordsOnly ? redLetterPath : readerPath) + passageSearch("", edition.id, selections, mode);
    const references = selections.map(selection => displayPassage(selection, catalog)).join("; ");
    return <ShareLinkButton key={path} path={path} title={`${references} (${edition.id.toUpperCase()})`} />;
  }

  const selectionActions = selectionAnchor ? {
    address: selectionAnchor,
    content: <div className="reader__selection-actions" role="group" aria-label="Verse selection">
      <button type="button" disabled={!copyableVerses.length} onClick={() => void copySelection()}>Copy</button>
      {!overlay && !!copyableVerses.length && sharePassages(selectionPassages, speech && !wordsOnly ? wordsOfJesusMode : null)}
      {!overlay && !!copyableVerses.length && <button type="button" aria-haspopup="dialog"
        onClick={() => showDialog({ kind: "external-study", verses: visibleSelection })}>Open in</button>}
      {wordStudySelection && <button type="button" aria-haspopup="dialog"
        onClick={() => showDialog({ kind: "word-study", selection: wordStudySelection })}>Word Study</button>}
      {interlinearReference && <button type="button" aria-haspopup="dialog"
        onClick={() => showDialog({ kind: "interlinear", reference: interlinearReference })}>Interlinear</button>}
      {(speech || favorites) && selectionPassages.length > 0 && contextLink(selectionPassages)}
      <button type="button" onClick={() => clearSelection(selectionAnchor, currentSelection?.entry)}>Clear selection</button>
      <span role="status">{copyStatus && copyStatus.addresses === selectedLabels ? copyStatus.message : ""}</span>
    </div>,
  } : undefined;

  return <>
    {pageTitle && <PageHeading parent={searchResultsParent} share={{
      path: favoriteOnly ? favoritesPath + favoriteChapterSearch(chapter)
        : (wordsOnly ? redLetterPath : readerPath) + passageSearch("", edition.id, [chapter], readingMode),
      title: `${displayPassage(chapter, catalog)} (${edition.id.toUpperCase()}) · ${pageTitle}`,
      label: "Share chapter",
    }}>{pageTitle}</PageHeading>}
    <div className="reader">
      <div className="reader__toolbar" role="group" aria-label={favoriteOnly ? "Favorite Verses controls" : "Reader controls"}>
        {(view.kind === "chapter" || split || indexedChapters) && <>
          <button type="button" className="reader__passage" aria-haspopup="dialog" onClick={() => showDialog({ kind: "chapter" })}>
            <span>{multiple ? "Choose chapter" : label}</span><NavigationIcon name="chevron" />
          </button>
          {split ? <button type="button" onClick={toggleSplitView} aria-label="Exit Split View">Single view</button>
          : !favorites && <button type="button" aria-haspopup="dialog" aria-label={`Change Bible edition, ${edition.id.toUpperCase()} selected`}
            onClick={() => showDialog({ kind: "edition" })}>
            {edition.id.toUpperCase()}<NavigationIcon name="chevron" />
          </button>}
        </>}
        {!favorites && (!speech || speechChapters) && <button type="button" className="reader__search" aria-haspopup="dialog"
          aria-label={allowSplit ? "Search Scripture" : "Search by reference"}
          onClick={() => showDialog({ kind: "search", input: multiple
            ? requests.map(entry => displayPassage(entry, catalog)).join("; ") : undefined })}>
          <NavigationIcon name="search" /><span>Search</span>
        </button>}
        {!standalone && <button type="button" className="reader__settings" aria-haspopup="dialog" aria-label="Reading settings"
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
            <p>{split ? "Split View" : edition.label}{speech && " · Words of Jesus only"}{favorites && !favoriteOnly && " · Favorite Verses only"}</p>
            {(speech || favorites) && <p>{contextLink(requests)}</p>}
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
              verses={chapterVerses}
              selectedLabels={selectedLabels}
              onToggleSelection={toggleSelection}
              selectionActions={selectionActions} />
          ) : <p role="status">There is no verse text in this chapter of the selected edition.</p>)}
          <nav className="reader__chapter-nav" aria-label="Chapter navigation">
            <ChapterButton labeled direction="previous" destination={previousLabel} onClick={previousChapter} />
            <ChapterButton labeled direction="next" destination={nextLabel} onClick={nextChapter} />
          </nav>
        </> : speech || favorites ? <>
          {speech && !speechChapters && <div className="reader__speech-unavailable">
            <p>Words of Jesus is available in KJV and WEB.</p>
            <div className="reader-dialog__actions">
              <button type="button" onClick={() => openPassages("kjv", [chapter])}>Use KJV</button>
              <button type="button" onClick={() => openPassages("web", [chapter])}>Use WEB</button>
            </div>
          </div>}
          {excerptEntries.map(({ passage: selection, result, verses }, index) => (
            <section className="reader__selection" data-selection-entry={index} key={`${readerLocation(selection)}-${index}`}>
              {multiple && !selection.endChapter && <h3>{displayPassage(selection, catalog)}</h3>}
              {verses.length ? <PassageVerses {...verseProps} verses={verses} chapterHeadings={!!selection.endChapter}
                connectionLink={undefined} selectedLabels={selectedLabels} onToggleSelection={address => toggleSelection(address, index)}
                followCrossReference={favorites ? target => {
                  void navigate(readerPath + passageSearch("", edition.id, [target], null));
                } : verseProps.followCrossReference}
                selectionActions={index === excerptActionEntry ? selectionActions : undefined} />
                : <p role="status">{!result.ok && (!speech || result.status !== "unavailable-text") ? readerError(result.status)
                  : speech ? "This edition has no marked words of Jesus in this passage." : "There is no verse text for this reference."}</p>}
            </section>
          ))}
          {chapterNavigation && <nav className="reader__chapter-nav" aria-label={speech ? "Marked chapter navigation" : "Favorite chapter navigation"}>
            <ChapterButton labeled marked={!!speech} direction="previous" destination={previousLabel} onClick={previousChapter} />
            <ChapterButton labeled marked={!!speech} direction="next" destination={nextLabel} onClick={nextChapter} />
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
        favoriteFilter={allowSplit ? { active: !!favorites, onToggle: setFavoriteFilter } : undefined}
        onFilter={enabled => openPassages(edition.id, requests, undefined, enabled ? wordsOfJesusMode : null)} onClose={closeDialog} />
        : control?.kind === "interlinear" ? <InterlinearDialog key={control.reference} catalog={catalog}
          reference={control.reference} onClose={closeDialog} />
        : control?.kind === "word-study" ? <WordStudyDialog selection={control.selection} catalog={catalog}
          redLetter={redLetter} onClose={closeDialog} onOpenReference={reference => openPassages(edition.id, [reference], undefined, null)} />
        : control?.kind === "external-study" ? <ExternalStudyDialog catalog={catalog} verses={control.verses} onClose={closeDialog} />
        : control && <ReaderDialog control={control} catalog={pickerCatalog}
        passage={control.kind === "edition" && currentSelection && view.kind === "chapter" ? chapter : pickerPassage} edition={edition.id}
        editions={wordsOnly ? speechEditions : undefined} singleChapter={!!split} onClose={closeDialog} onOpen={openPassages}
        allowWordingSearch={allowSplit && control.kind === "search"} />}
    </div>
    <p className="reader__credits">
      {split ? <><ContextualLink to={credits + "#kjv"} returnLabel="Reader">KJV source</ContextualLink>
        {" · "}<ContextualLink to={credits + "#grctr"} returnLabel="Reader">Greek TR source</ContextualLink></>
        : overlay
        ? <a href={credits + "#" + edition.id} target="_blank" rel="noopener noreferrer">Sources and Attributions ↗</a>
        : <ContextualLink to={credits + "#" + edition.id} returnLabel={standalone ? undefined : "Reader"}>Sources and Attributions</ContextualLink>}
    </p>
  </>;
}
