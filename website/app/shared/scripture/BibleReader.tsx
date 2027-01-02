import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router";
import { ContextualLink, isPlainLinkClick, takeContextualScroll } from "../ContextualLink";
import { ModalCloseButton } from "../ModalDialog";
import { NavigationIcon } from "../NavigationIcon";
import { PageHeading } from "../PageHeading";
import { ShareLinkButton } from "../ShareLinkButton";
import { currentSiteMap } from "../site-map/current";
import { requireDestinationUrl } from "../site-map/projection";
import { favoriteChapterIndex, favoriteVersesEdition, favoriteVersesMode, type FavoriteChapter } from "./favorite-verse-chapters";
import { chapterPickerCatalog, displayPassage, type PassageCatalog } from "./PassageBookOptions";
import type { DevotionalReaderPlan } from "./devotional";
import { devotionalDate, devotionalMode, devotionalSearch } from "./devotional-link";
import { dailyEdition, dailyEditions, readDailyEdition, rememberDailyEdition } from "./daily-edition";
import { useDailyDate } from "./useDailyDate";
import { ExternalStudyDialog } from "./ExternalStudyDialog";
import type { SelectedStudyVerse } from "./external-study-links";
import { PassageVerses } from "./PassageVerses";
import { useVerseSelection } from "./VerseSelection";
import VerseSelectionActions from "./VerseSelectionActions";
import { ReaderDialog, ReaderModal, type ReaderControl } from "./ReaderDialog";
import { ReaderModes } from "./ReaderModes";
import { ChapterButton } from "./ReaderChapterButton";
import { getFavoriteVerseCollection, getPreviewEdition, getSpeechChapterIndex, previewEditions, usePreviewEdition } from "./preview";
import type { PassageReference } from "./preview-references";
import {
  adjacentChapter, chapterAddress, defaultReaderPassage, parseReaderLocation, readerError, readerLocation,
  readReaderChapter, readReaderPassages, readReaderResume, saveReaderResume, selectedChapterPassages, selectedExcerptPassages, selectedRows,
  type ReaderChapter, type ReaderPassage, type ReaderResume,
} from "./reader-location";
import { useRedLetterPreference } from "./red-letter-preference";
import { SplitViewReading } from "./SplitViewReading";
import { comparisonAnchors, type SplitPair } from "./split-verse-pairs";
import { comparisonEditions, preferredSplitPair, readSplitView, saveSplitPair, splitLabel, splitViewMode, type SplitReading } from "./split-view-readings";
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
  | { kind: "devotional"; plan: DevotionalReaderPlan; entries: readonly ReaderPassage[] }
  | { kind: "selections"; entries: readonly ReaderPassage[] }
  | { kind: "speech"; selections: readonly PassageReference[]; entries: readonly ReaderPassage[];
      indexedChapters: readonly PassageReference[] | null }
  | { kind: "favorites"; chapters: readonly FavoriteChapter[]; index: number; entries: readonly ReaderPassage[] }
);

const credits = requireDestinationUrl(currentSiteMap, "sources-and-attributions");
const readerPath = requireDestinationUrl(currentSiteMap, "immersive-bible");
const dailyPath = requireDestinationUrl(currentSiteMap, "daily");
const redLetterPath = requireDestinationUrl(currentSiteMap, "red-letter-bible");
const favoritesPath = requireDestinationUrl(currentSiteMap, "favorite-verses");
const parallelsPath = requireDestinationUrl(currentSiteMap, "parallel-gospel");
const connectionsPath = requireDestinationUrl(currentSiteMap, "testament-connections");
const speechEditions = previewEditions.filter(edition => supportsWordsOfJesus(edition.id));
const devotionalEditions = previewEditions.filter(edition => Object.hasOwn(dailyEditions, edition.id));
type ReaderPanel = ReaderControl | { kind: "settings" } | { kind: "modes" }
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
  search: string, date: string | null, preferredEdition: string, standalone: StandaloneReading | undefined, fullReader: boolean, resume: ReaderResume | null,
): Promise<ReaderView> {
  const params = new URLSearchParams(search);
  if (date && fullReader && params.get("mode") === devotionalMode) {
    const { devotionalReaderPlan } = await import("./devotional");
    const plan = devotionalReaderPlan(date, dailyEdition(params.get("edition")), params.get("reading"));
    const edition = devotionalEditions.find(item => item.id === plan.edition);
    if (!edition) throw new Error("The devotional edition is unavailable");
    const catalog = await getPreviewEdition(edition.id);
    const { passage } = plan;
    const entries = await readReaderPassages(catalog, [passage]);
    return { kind: "devotional", plan, edition, catalog, passage, entries, message: plan.notice };
  }
  if (standalone === favoriteVersesMode || (fullReader && params.get("mode") === favoriteVersesMode)) {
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
  if (fullReader && params.get("mode") === splitViewMode) {
    const requested = references.length === 0 ? defaultPassage : selections.length === 1 ? first : null;
    if (requested && comparisonEditions(requested.book).some(item => item.id === edition.id)) {
      const returnEdition = editions.find(item => item.id === params.get("returnEdition"))?.id ?? edition.id;
      const reading = await readSplitView(catalog, requested, returnEdition, params).catch(() => null);
      const kjv = editions.find(item => item.id === "kjv");
      if (reading && kjv) return { kind: "split", edition: kjv, catalog: reading.catalog,
        passage: reading.passage, reading, message: reading.message ?? message };
      message ??= "Split View could not load both editions for this chapter.";
    } else {
      message ??= "Choose one chapter in a supported edition to use Split View.";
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

function passageSearch(search: string, edition: string, selections: readonly PassageReference[], mode: ReadingMode, returnEdition?: string, pair?: SplitPair) {
  const params = new URLSearchParams(search);
  params.delete("date");
  params.delete("reading");
  params.set("edition", edition);
  params.delete("ref");
  for (const selection of selections) params.append("ref", readerLocation(selection));
  if (mode) params.set("mode", mode);
  else params.delete("mode");
  if (mode === splitViewMode && returnEdition && returnEdition !== edition) params.set("returnEdition", returnEdition);
  else params.delete("returnEdition");
  if (mode === splitViewMode && pair) {
    params.set("left", pair.left);
    params.set("right", pair.right);
  } else {
    params.delete("left");
    params.delete("right");
  }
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

function ReaderSettings({ supported, highlighted, onHighlight, overlayFilter, onClose }: {
  supported: boolean;
  highlighted: boolean;
  onHighlight: (enabled: boolean) => void;
  overlayFilter?: { active: boolean; onToggle: (enabled: boolean) => void };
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
    {overlayFilter && <label className="reader-settings__option">
      <input type="checkbox" checked={overlayFilter.active} disabled={!supported && !overlayFilter.active}
        aria-describedby={supported ? undefined : availabilityId}
        onChange={event => overlayFilter.onToggle(event.currentTarget.checked)} />
      Show only words of Jesus
    </label>}
    {!supported && <p className="reader-dialog__hint" id={availabilityId}>Red-letter reading is available in KJV and WEB.</p>}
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
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const devotionalId = useId();
  const devotionalFocus = useRef<"edition" | "tab" | null>(null);
  const clearAnchor = useRef<{ search: string; address: string; top: number } | null>(null);
  const changedColumn = useRef<number | null>(null);
  const landingSearch = useRef<string | null>(null);
  const wordsOnly = standalone === wordsOfJesusMode;
  const favoriteOnly = standalone === favoriteVersesMode;
  const fullReader = !overlay && !standalone;
  const entryParams = new URLSearchParams(search);
  const daily = fullReader && entryParams.get("mode") === devotionalMode;
  const today = useDailyDate(daily);
  const date = today && devotionalDate(entryParams.get("date"), today);
  const requestKey = JSON.stringify([key, preferredEdition, retry, standalone, date]);
  const linkedQuery = fullReader ? entryParams.get(scriptureQueryParam) : null;
  const linkedSearch: ReaderControl | null = linkedQuery === null ? null : {
    kind: "search", wording: { query: linkedQuery.trim(), page: Number(entryParams.get("page")) },
  };
  const searchResultsReturn: unknown = state?.searchResultsReturn;
  const searchResultsParent = fullReader && typeof searchResultsReturn === "string" && searchResultsReturn.startsWith(pathname + "?")
    ? { to: searchResultsReturn, title: "search results" } : undefined;
  const resumeOnEntry = fullReader && !["edition", "ref", "mode"].some(param => entryParams.has(param));

  useEffect(() => {
    let current = true;
    if (daily && !date) return;
    void loadReader(search, date, preferredEdition, standalone, fullReader, resumeOnEntry ? readReaderResume() : null).then(
      view => {
        if (!current) return;
        if (fullReader && view.kind === "chapter" && !view.message && view.reading.chapter.verses.some(verse => verse.text)) {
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
  }, [search, daily, date, preferredEdition, requestKey, standalone, fullReader, resumeOnEntry, navigate, pathname, state]);

  const clearedChapter = loaded?.clearedChapter;
  const view = loaded?.forKey === requestKey ? loaded.view
    : clearedChapter?.search === search ? clearedChapter.view : undefined;

  useEffect(() => {
    if (!view || loaded?.forKey !== requestKey) return;
    const column = changedColumn.current;
    changedColumn.current = null;
    if (column !== null && view.kind === "split") {
      const picker = body.current?.querySelectorAll<HTMLButtonElement>(".split-reading__columns .choice-trigger")[column];
      picker?.focus({ preventScroll: true });
      picker?.scrollIntoView({ block: "nearest" });
      return;
    }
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
    if (view.kind === "devotional") {
      const focus = devotionalFocus.current;
      devotionalFocus.current = null;
      if (focus) {
        const target = body.current?.closest(".reader")?.querySelector<HTMLElement>(
          focus === "edition" ? ".reader__edition" : '[role="tab"][aria-selected="true"]',
        );
        window.scrollTo({ top: 0, behavior: "instant" });
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: "nearest", behavior: "instant" });
        return;
      }
      heading.current?.focus({ preventScroll: true });
      return;
    }
    if (favoriteOnly || !new URLSearchParams(search).has("ref")) return;
    const target = body.current?.querySelector<HTMLElement>("[data-selected]") ?? heading.current;
    target?.focus({ preventScroll: true });
    const firstSplitVerse = view.kind === "split" && view.passage.verse === view.reading.rows[0]?.label;
    (firstSplitVerse ? heading.current : target)?.scrollIntoView({ block: "start" });
  }, [view, loaded?.forKey, requestKey, search, key, navigationType, favoriteOnly]);

  const { current: currentSelection, addresses: selectedLabels, anchor: selectionAnchor, toggle, clear } =
    useVerseSelection(requestKey, view?.kind === "chapter" ? view.reading.selectedLabels : undefined);

  function exitDevotional(singleOnly = false) {
    const origin: unknown = state?.devotionalOrigin;
    const nextState = { ...state };
    delete nextState.devotionalOrigin;
    const original = typeof origin === "string" && origin.startsWith("?") ? origin : "";
    const resume = singleOnly && new URLSearchParams(original).has("mode");
    void navigate({ pathname, search: resume ? "" : original }, { state: nextState });
  }

  const loadingHeading = pageTitle && <PageHeading parent={searchResultsParent}>{pageTitle}</PageHeading>;
  if (view === undefined) return <>
    {loadingHeading}
    <div className="reader__status" role="status">{favoriteOnly ? "Loading favorite verses…" : "Loading Scripture…"}</div>
  </>;
  if (view === null) return <>
    {loadingHeading}
    <div className="reader__status" role="status">
      {favoriteOnly ? "The favorite verses couldn’t be loaded." : "The Bible reading could not be loaded."}{" "}
      <button type="button" onClick={() => setRetry(value => value + 1)}>Retry</button>
      {daily && <button type="button" onClick={() => exitDevotional()}>Return to Bible</button>}
    </div>
  </>;

  const { edition, catalog, passage, message } = view;
  const plan = view.kind === "devotional" ? view.plan : null;
  const editionChoice = plan?.requested ?? edition.id;
  const openReading = (index: number, choice?: string) => {
    if (!plan || !plan.references[index] || (index === plan.active && !choice)) return;
    const requested = choice ? dailyEdition(choice) : plan.requested;
    if (choice) rememberDailyEdition(requested);
    devotionalFocus.current = choice ? "edition" : "tab";
    void navigate({ pathname, search: devotionalSearch(plan.date, requested, index) }, { replace: true, state });
  };
  const split = view.kind === "split" ? view.reading : null;
  const supportsRedLetter = split ? supportsWordsOfJesus(split.left.id) || supportsWordsOfJesus(split.right.id)
    : supportsWordsOfJesus(edition.id);
  const speech = view.kind === "speech" ? view : null;
  const favorites = view.kind === "favorites" ? view : null;
  const readingMode = split ? splitViewMode : favorites ? favoriteVersesMode : speech && !wordsOnly ? wordsOfJesusMode : null;
  const speechChapters = speech?.indexedChapters;
  const indexedChapters = favorites ? favorites.chapters.map(({ passage }) => passage) : speechChapters;
  const multiple = !!plan || view.kind === "selections" || (speech?.selections.length ?? 0) > 1;
  const chapterNavigation = view.kind === "chapter" || !!split || !!favorites || (!!speechChapters && !multiple);
  const chapter = { book: passage.book, chapter: passage.chapter };
  const excerptEntries = "entries" in view ? view.entries.map(({ passage, result }) => ({
    passage, result, verses: !result.ok ? [] : speech ? result.value.flatMap(row => {
      const redLetterExcerpts = speechExcerpts(row.verse);
      return redLetterExcerpts.length ? [{ ...row, redLetterExcerpts }] : [];
    }) : result.value,
  })) : [];
  const excerptActionEntry = currentSelection?.entry ?? excerptEntries.findIndex(({ verses }) =>
    verses.some(({ book, chapter, verse }) => `${book}.${chapter}.${verse.label}` === selectionAnchor));
  const chapterVerses = view.kind === "chapter"
    ? view.reading.chapter.verses.map(verse => ({ book: chapter.book, chapter: Number(chapter.chapter), verse })) : [];
  const visibleSelection = selectedRows(view.kind === "chapter" ? chapterVerses : excerptEntries.flatMap(({ verses }) => verses), selectedLabels);
  const selectedVerse = selectedLabels?.size === 1 && visibleSelection[0]?.verse.text ? visibleSelection[0] : undefined;
  const selectionPassages = !selectedLabels?.size ? [] : view.kind === "chapter"
    ? currentSelection ? selectedChapterPassages(view.reading.chapter, selectedLabels) : [passage]
    : selectedExcerptPassages(visibleSelection);
  const canOpenConnections = !overlay && !standalone;
  const showConnectionGutter = canOpenConnections && supportsConnectionGutter(edition.id, catalog.lookup.revision);
  const toolPassage = selectionPassages.length === 1 ? selectionPassages[0] : multiple ? undefined : passage;
  const gospel = toolPassage && ["MAT", "MRK", "LUK", "JHN"].includes(toolPassage.book);
  const comparePath = gospel ? parallelsPath + "?" + new URLSearchParams({
    edition: edition.id, ref: readerLocation(toolPassage),
  }) : parallelsPath;
  const mappedVerse = selectedVerse && showConnectionGutter
    ? connectionForVerse(readerLocation({ book: selectedVerse.book, chapter: String(selectedVerse.chapter), verse: selectedVerse.verse.label }),
      selectedVerse.verse.covers, edition.id) : null;
  const connectionAnchor = toolPassage && parseConnectionReference(edition.id === connectionEdition
    ? readerLocation(toolPassage) : chapterAddress(toolPassage));
  const connectionsUrl = connectionsPath + (mappedVerse
    ? connectionSearch(mappedVerse.passage, mappedVerse.sameNumber ? edition.id : undefined)
    : connectionAnchor ? connectionSearch(connectionAnchor) : "");
  const selectedPassages = view.kind === "selections" && view.entries.every(({ result }) => result.ok && result.value.length)
    ? view.entries.flatMap(({ result }) => result.ok ? result.value : []) : [];
  const previous = favorites ? favorites.chapters[favorites.index - 1]?.passage : view.kind === "chapter" || split ? adjacentChapter(catalog, chapter, -1)
    : speechChapters && !multiple ? adjacentSpeechChapter(speechChapters, catalog.bookOrder, chapter, -1) : null;
  const next = favorites ? favorites.chapters[favorites.index + 1]?.passage : view.kind === "chapter" || split ? adjacentChapter(catalog, chapter, 1)
    : speechChapters && !multiple ? adjacentSpeechChapter(speechChapters, catalog.bookOrder, chapter, 1) : null;
  const previousLabel = previous ? displayPassage(previous, catalog) : undefined;
  const nextLabel = next ? displayPassage(next, catalog) : undefined;
  const label = plan ? "Daily Devotional" : multiple ? "Selected passages" : displayPassage(speech ? passage : chapter, catalog);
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
    mode: ReadingMode = readingMode, pair: SplitPair | undefined = split?.pair) {
    setDialog(null);
    const nextSearch = favoriteOnly && selections[0] ? favoriteChapterSearch(selections[0])
      : passageSearch(fullReader ? withoutScriptureSearch(search) : search, nextEdition, selections, mode, split?.returnEdition, pair);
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
  const canOpenSplit = fullReader && !multiple && comparisonEditions(chapter.book).some(item => item.id === edition.id);

  function toggleSplitView() {
    if (split) {
      openPassages(split.exit.edition, [split.exit.passage], undefined, null);
    } else if (canOpenSplit) {
      const sameChapter = selectedVerse?.book === chapter.book && String(selectedVerse.chapter) === chapter.chapter;
      const verse = sameChapter && selectedVerse.verse.covers.length === 1
        ? selectedVerse.verse.label : currentSelection ? undefined : passage.verse;
      openPassages(edition.id, [{ ...chapter, verse }], undefined, splitViewMode, preferredSplitPair(chapter.book, edition.id));
    }
  }

  function openDevotional() {
    setDialog(null);
    void navigate({ pathname, search: devotionalSearch(undefined, readDailyEdition()) }, {
      state: { ...state, devotionalOrigin: withoutScriptureSearch(search) },
    });
  }

  function setFavoriteFilter(enabled: boolean) {
    setDialog(null);
    const nextState = { ...state };
    let nextSearch: string;
    if (enabled) {
      nextState.favoriteVersesOrigin = readingMode || plan ? "" : withoutScriptureSearch(search);
      nextSearch = passageSearch("", favoriteVersesEdition, [chapter], favoriteVersesMode);
    } else {
      nextSearch = typeof nextState.favoriteVersesOrigin === "string" && nextState.favoriteVersesOrigin.startsWith("?")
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
    clear();
    if (view?.kind === "chapter" && passage.verse) openPassages(edition.id, [chapter], address);
  }

  function toggleSelection(address: string, entry?: number) {
    if (selectedLabels?.size === 1 && selectedLabels.has(address)) clearSelection(address, entry);
    else toggle(address, entry);
  }

  function sharePassages(selections: readonly PassageReference[], mode: ReadingMode = null, label = "Share") {
    if (!selections.length) return null;
    const path = (wordsOnly ? redLetterPath : readerPath) + passageSearch("", edition.id, selections, mode);
    const references = selections.map(selection => displayPassage(selection, catalog)).join("; ");
    return <ShareLinkButton key={path} path={path} label={label} title={`${references} (${edition.id.toUpperCase()})`} />;
  }

  const selectionActions = selectionAnchor ? {
    address: selectionAnchor,
    content: <VerseSelectionActions catalog={catalog} verses={visibleSelection}
      allowStudy={!!selectedVerse && (!passage.endVerse || !!currentSelection)}
      onClear={() => clearSelection(selectionAnchor, currentSelection?.entry)}
      onOpenReference={reference => openPassages(edition.id, [reference], undefined, null)}
      share={sharePassages(selectionPassages, speech && !wordsOnly ? wordsOfJesusMode : null)}>
      {(speech || favorites || (multiple && selectionPassages.length === 1)) && selectionPassages.length > 0 && contextLink(selectionPassages)}
    </VerseSelectionActions>,
  } : undefined;

  return <>
    {pageTitle && <PageHeading parent={searchResultsParent} share={plan ? {
      path: readerPath + devotionalSearch(plan.date, plan.requested, plan.active),
      title: plan.label + " · Daily Devotional (" + plan.edition.toUpperCase() + ")",
      label: "Share devotional",
    } : {
      path: favoriteOnly ? favoritesPath + favoriteChapterSearch(chapter)
        : (wordsOnly ? redLetterPath : readerPath) + passageSearch("", edition.id, [chapter], readingMode, undefined, split?.pair),
      title: `${displayPassage(chapter, catalog)} (${split ? splitLabel(split.left.id) + " / " + splitLabel(split.right.id) : edition.id.toUpperCase()}) · ${pageTitle}`,
      label: "Share chapter",
    }}>{pageTitle}</PageHeading>}
    <div className="reader">
      <div className={split ? "reader__toolbar reader__toolbar--split" : "reader__toolbar"} role="group" aria-label={favoriteOnly ? "Favorite Verses controls" : "Reader controls"}>
        {(view.kind === "chapter" || split || indexedChapters) && (
          <button type="button" className="reader__passage" aria-label={multiple ? "Choose chapter" : label} aria-haspopup="dialog" onClick={() => showDialog({ kind: "chapter" })}>
            <span>{multiple ? "Choose chapter" : label}</span><NavigationIcon name="chevron" />
            <NavigationIcon name="bible" />
          </button>
        )}
        {plan && <button type="button" className="devotional-return" onClick={() => exitDevotional()} aria-label="Return to Bible" title="Return to Bible">
          <NavigationIcon name="bible" /><span>Return to Bible</span>
        </button>}
        {split ? <button type="button" className="reader__single-view" onClick={toggleSplitView} aria-label="Exit Split View">Single<span>view</span></button>
          : !favorites && (!speech || speechChapters) && <button type="button" className="reader__edition" aria-haspopup="dialog" aria-label={`Change Bible edition, ${editionChoice.toUpperCase()} selected`}
            onClick={() => showDialog({ kind: "edition", devotional: !!plan, references: multiple && !plan ? requests : undefined })}>
            {editionChoice.toUpperCase()}<NavigationIcon name="chevron" />
          </button>}
        {(!favorites || fullReader) && (!speech || speechChapters) && <button type="button" className="reader__search" aria-haspopup="dialog"
          aria-label={fullReader ? "Search Scripture" : "Search by reference"}
          onClick={() => showDialog({ kind: "search", input: !plan && multiple
            ? requests.map(entry => displayPassage(entry, catalog)).join("; ") : undefined })}>
          <NavigationIcon name="search" /><span>Search</span>
        </button>}
        {fullReader && <button type="button" className="reader__modes" aria-haspopup="dialog" aria-label="Modes and tools"
          title="Modes and tools" onClick={() => showDialog({ kind: "modes" })}>
          <NavigationIcon name="modes" /><span>Modes and tools</span>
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
            {plan && <p className="devotional-date">{plan.label} · Bible in a Year{plan.day && " · Day " + plan.day}</p>}
            <p>{split ? "Split View · KJV numbering" : edition.label}{speech && " · Words of Jesus only"}{favorites && !favoriteOnly && " · Favorite Verses only"}</p>
            {plan && <>
              {!plan.day && <p>February 29 is a catch-up day. The regular plan resumes March 1.</p>}
              <div role="tablist" aria-label="Devotional passages" className="devotional-tabs"
                onKeyDown={event => {
                  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                  const count = plan.references.length;
                  const target = { ArrowLeft: (plan.active + count - 1) % count, ArrowRight: (plan.active + 1) % count,
                    Home: 0, End: count - 1 }[event.key];
                  if (target === undefined) return;
                  event.preventDefault();
                  openReading(target);
                }}>
                {plan.references.map((reference, index) => <button type="button" role="tab" key={reference}
                  id={`${devotionalId}-tab-${index}`} aria-controls={devotionalId} aria-selected={index === plan.active}
                  tabIndex={index === plan.active ? 0 : -1} onClick={() => openReading(index)}>{reference}</button>)}
              </div>
              <p>Passage {plan.active + 1} of {plan.references.length}</p>
            </>}
            {(speech || favorites) && <p>{contextLink(requests)}</p>}
            {!!selectedPassages.length && <div className="reader__selection-actions reader__selection-actions--passages">
              {sharePassages(requests, null, "Share all")}
              <button type="button" aria-haspopup="dialog" onClick={() => showDialog({ kind: "external-study", verses: selectedPassages })}>Open all in</button>
            </div>}
          </div>
          {chapterNavigation && <ChapterButton direction="next" destination={nextLabel} onClick={nextChapter} marked={!!speech} />}
        </header>

        {split && <SplitViewReading key={readerLocation(chapter)} reading={split} redLetter={redLetter}
          onChange={(pair, side) => {
            changedColumn.current = side === "left" ? 0 : 1;
            saveSplitPair(chapter.book, split.returnEdition, pair);
            openPassages("kjv", [passage], undefined, splitViewMode, pair);
          }}
          followCrossReference={(target, id) => {
            const ref = comparisonAnchors(id, readerLocation(target))[0];
            const anchor = ref && parseReaderLocation(ref);
            verseProps.followCrossReference(anchor || target);
          }} />}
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
        </> : <>
          {speech && !speechChapters && <div className="reader__speech-unavailable">
            <p>Words of Jesus is available in KJV and WEB.</p>
            <div className="reader-dialog__actions">
              <button type="button" onClick={() => openPassages("kjv", [chapter])}>Use KJV</button>
              <button type="button" onClick={() => openPassages("web", [chapter])}>Use WEB</button>
            </div>
          </div>}
          {excerptEntries.map(({ passage: selection, result, verses }, index) => (
            <section className="reader__selection" data-selection-entry={index} key={`${readerLocation(selection)}-${index}`}
              {...plan && { role: "tabpanel", tabIndex: 0, id: devotionalId, "aria-labelledby": `${devotionalId}-tab-${plan.active}` }}>
              {multiple && (!selection.endChapter || !verses.length) && <h3>{displayPassage(selection, catalog)}</h3>}
              {verses.length ? <PassageVerses {...verseProps} verses={verses} chapterHeadings={!!selection.endChapter}
                connectionLink={plan || view.kind === "selections" ? verseProps.connectionLink : undefined}
                selectedLabels={selectedLabels} onToggleSelection={address => toggleSelection(address, index)}
                followCrossReference={favorites ? target => {
                  void navigate(readerPath + passageSearch("", edition.id, [target], null));
                } : verseProps.followCrossReference}
                selectionActions={index === excerptActionEntry ? selectionActions : undefined} />
                : <p role="status">{!result.ok && (!speech || result.status !== "unavailable-text") ? readerError(result.status)
                  : speech ? "This edition has no marked words of Jesus in this passage." : "There is no verse text for this reference."}</p>}
            </section>
          ))}
          {plan && <nav className="reader__chapter-nav devotional-nav" aria-label="Devotional navigation">
            {plan.active > 0 && <button type="button" onClick={() => openReading(plan.active - 1)}>
              <NavigationIcon name="chevron" />Previous passage
            </button>}
            {plan.active + 1 < plan.references.length
              ? <button type="button" onClick={() => openReading(plan.active + 1)}>Next passage<NavigationIcon name="chevron" /></button>
              : <div className="devotional-returns">
                <button type="button" onClick={() => exitDevotional()}>Return to Bible</button>
                <button type="button" onClick={() => void navigate(`${dailyPath}?date=${plan.date}#daily-devotional`)}>Return to Daily</button>
              </div>}
          </nav>}
          {chapterNavigation && <nav className="reader__chapter-nav" aria-label={speech ? "Marked chapter navigation" : "Favorite chapter navigation"}>
            <ChapterButton labeled marked={!!speech} direction="previous" destination={previousLabel} onClick={previousChapter} />
            <ChapterButton labeled marked={!!speech} direction="next" destination={nextLabel} onClick={nextChapter} />
          </nav>}
        </>}
      </div>
      {control?.kind === "modes" ? <ReaderModes
        current={plan ? "devotional" : split ? "split" : speech ? "speech" : favorites ? "favorites" : "single"}
        actions={{
          single: plan ? () => exitDevotional(true) : split ? toggleSplitView : favorites ? () => setFavoriteFilter(false)
            : () => openPassages(edition.id, requests, undefined, null),
          split: split || canOpenSplit ? toggleSplitView : undefined,
          speech: supportsWordsOfJesus(edition.id) ? () => openPassages(edition.id, plan ? [] : requests, undefined, wordsOfJesusMode) : undefined,
          favorites: () => setFavoriteFilter(true),
          devotional: openDevotional,
        }}
        splitHint={multiple ? "Open one chapter to compare translations." : "Unavailable in the two Septuagint editions."}
        parallels={comparePath} connections={connectionsUrl} onClose={closeDialog} />
        : control?.kind === "settings" ? <ReaderSettings supported={supportsRedLetter} highlighted={redLetter}
          onHighlight={changeRedLetter} overlayFilter={overlay ? { active: !!speech,
            onToggle: enabled => openPassages(edition.id, requests, undefined, enabled ? wordsOfJesusMode : null),
          } : undefined} onClose={closeDialog} />
        : control?.kind === "external-study" ? <ExternalStudyDialog catalog={catalog} verses={control.verses} onClose={closeDialog} />
        : control && <ReaderDialog control={control} catalog={pickerCatalog}
        passage={control.kind === "edition" && currentSelection && view.kind === "chapter" ? chapter : pickerPassage}
        edition={control.kind === "edition" ? editionChoice : edition.id}
        editions={plan && control.kind === "edition" ? devotionalEditions : speech ? speechEditions : undefined}
        singleChapter={!!split} onClose={closeDialog}
        onOpen={plan && control.kind === "edition" ? id => openReading(plan.active, id)
          : favorites && control.kind === "search" ? (id, selections) => openPassages(id, selections, undefined, null) : openPassages}
        allowWordingSearch={fullReader && control.kind === "search"} />}
    </div>
    <p className="reader__credits">
      {split ? <>
        <ContextualLink to={credits + "#" + split.left.id} returnLabel="Reader">{splitLabel(split.left.id)} source</ContextualLink>
        {" · "}<ContextualLink to={credits + "#" + split.right.id} returnLabel="Reader">{splitLabel(split.right.id)} source</ContextualLink>
        <br />Verse mappings adapted from <a href="https://github.com/nida-institute/versification">Copenhagen Alliance / Nida Institute</a>
        {" and "}<a href="https://www.stepbible.org/">STEP Bible</a>. <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
      </>
        : overlay
        ? <a href={credits + "#" + edition.id} target="_blank" rel="noopener noreferrer">Sources and Attributions ↗</a>
        : <ContextualLink to={credits + "#" + edition.id} returnLabel={standalone ? undefined : "Reader"}>Sources and Attributions</ContextualLink>}
    </p>
  </>;
}
