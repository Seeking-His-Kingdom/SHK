import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import episodeIndex from "../../data/gospel-parallels/gospel-parallels.v1.json";
import { ContextualLink } from "../ContextualLink";
import { ModalCloseButton } from "../ModalDialog";
import { NavigationIcon } from "../NavigationIcon";
import { PageHeading } from "../PageHeading";
import { ShareLinkButton } from "../ShareLinkButton";
import { TranslationPicker } from "../TranslationPicker";
import { currentSiteMap, parallelGospelsName } from "../site-map/current";
import { requireDestinationUrl } from "../site-map/projection";
import { PassageVerses } from "./PassageVerses";
import { readGospelRange, type GospelRange, type GospelReading } from "./gospel-parallel-readings";
import type { ScriptureResult } from "./lookup";
import { getPreviewEdition, previewEditions, usePreviewEdition } from "./preview";
import { parseReaderLocation, readerError, readerLocation } from "./reader-location";
import { useRedLetterPreference } from "./red-letter-preference";
import type { PassageReference } from "./preview-references";
import { supportsWordsOfJesus } from "./words-of-jesus";
import "./gospel-parallels-layout.css";

const gospels = { MAT: "Matthew", MRK: "Mark", LUK: "Luke", JHN: "John" } as const;
type Gospel = keyof typeof gospels;
type GospelPassage = GospelRange & { book: Gospel };
const books = Object.keys(gospels) as Gospel[];
const readerPath = requireDestinationUrl(currentSiteMap, "immersive-bible");
const parallelsPath = requireDestinationUrl(currentSiteMap, "parallel-gospel");
const sourcesPath = requireDestinationUrl(currentSiteMap, "sources-and-attributions") + "#gospel-parallels";
const gospelEditionIds = new Set(["kjv", "web", "asv", "bsb", "bbe", "grctr"]);
const gospelEditions = previewEditions.filter(edition => gospelEditionIds.has(edition.id));
type Edition = (typeof gospelEditions)[number];

const episodes = episodeIndex.episodes.map(({ id, sourceTitle, passages }) => ({
  id,
  title: sourceTitle,
  passages: passages.map(({ start, end }): GospelPassage => {
    const first = parseReaderLocation(start);
    const last = parseReaderLocation(end);
    if (!first?.verse || !last?.verse || first.book !== last.book || !books.includes(first.book as Gospel)) {
      throw new Error(`Invalid Gospel range in episode ${id}: ${start}–${end}`);
    }
    return {
      book: first.book as Gospel,
      chapter: first.chapter,
      verse: first.verse,
      endChapter: first.chapter === last.chapter ? undefined : last.chapter,
      endVerse: last.verse,
    };
  }),
}));
type Episode = (typeof episodes)[number];
type EpisodeText = { bookNames: ReadonlyMap<string, string>; readings: ReadonlyMap<string, ScriptureResult<GospelReading>> };

function contextUrl(edition: string, reference: PassageReference) {
  return readerPath + "?" + new URLSearchParams({ edition, ref: readerLocation(reference) });
}

function versePosition(chapter: string, verse: string) {
  return Number(chapter) * 1000 + Number.parseInt(verse, 10);
}

function episodeAt(reference: PassageReference | null) {
  if (!reference) return -1;
  const position = versePosition(reference.chapter, reference.verse ?? "1");
  return episodes.findIndex(episode => episode.passages.some(passage => passage.book === reference.book
    && position >= versePosition(passage.chapter, passage.verse)
    && position <= versePosition(passage.endChapter ?? passage.chapter, passage.endVerse)));
}

function label(reference: GospelPassage) {
  const start = `${gospels[reference.book]} ${reference.chapter}:${reference.verse}`;
  if (reference.endChapter) return `${start}–${reference.endChapter}:${reference.endVerse}`;
  return reference.verse === reference.endVerse ? start : `${start}–${reference.endVerse}`;
}

function gospelShareQuery(edition: string, filters: readonly Gospel[], episode?: Episode, account?: Gospel) {
  const query = new URLSearchParams({ edition });
  if (episode) query.set("episode", episode.id);
  if (account) query.set("account", account);
  for (const book of filters) query.append("gospel", book);
  return query;
}

function Account({ references, text, edition, redLetter, shareQuery, linkedVerses, episode }: {
  references: GospelPassage[];
  text: EpisodeText | null | undefined;
  edition: Edition;
  redLetter: boolean;
  shareQuery: URLSearchParams;
  linkedVerses?: readonly string[];
  episode: Episode;
}) {
  const navigate = useNavigate();
  const account = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<ReadonlySet<string>>(() => new Set(linkedVerses));
  const passages = references.map(reference => ({ reference, reading: text?.readings.get(readerLocation(reference)) }));
  const verseKeys = passages.map(({ reading }) => new Set(reading?.ok ? reading.value.verses
    .filter(({ verse }) => verse.text.trim()).map(({ book, chapter, verse }) => `${book}.${chapter}.${verse.label}`) : []));
  const selectedKeys = [...selection].filter(address => verseKeys.some(keys => keys.has(address)));
  const anchor = selectedKeys.at(-1);
  const actionPassage = verseKeys.findIndex(keys => anchor && keys.has(anchor));
  const selectionQuery = new URLSearchParams(shareQuery);
  for (const address of selectedKeys) selectionQuery.append("verse", address);

  const linkedAnchor = linkedVerses?.at(0);
  useEffect(() => {
    if (!linkedAnchor || !text) return;
    const row = account.current?.querySelector(`[data-verse-address="${CSS.escape(linkedAnchor)}"]`);
    if (row?.getClientRects().length) row.scrollIntoView({ block: "center" });
  }, [linkedAnchor, text]);

  function toggleVerse(address: string) {
    setSelection(previous => {
      const next = new Set(previous);
      if (next.has(address)) next.delete(address);
      else next.add(address);
      return next;
    });
  }

  function clearSelection(address: string) {
    account.current?.querySelector<HTMLButtonElement>(`[data-verse-address="${CSS.escape(address)}"] .reader__verse-number`)
      ?.focus({ preventScroll: true });
    setSelection(new Set());
  }

  return <div className="gospel-layout__account" ref={account}>
    {passages.map(({ reference, reading }, index) => {
      const address = readerLocation(reference);
      return <div className="gospel-layout__passage" key={address}>
        <div className="gospel-layout__reference">
          <strong>{label(reference)}</strong>
          <ContextualLink to={contextUrl(edition.id, reference)}>
            Read in context <NavigationIcon name="arrow-right" />
          </ContextualLink>
        </div>
        {text === undefined ? <p role="status">Loading passage…</p>
          : reading?.ok && text ? <>
            {reading.value.omitted.length > 0 && <p className="gospel-layout__reading-note">
              Verse text omitted: {reading.value.omitted.join(", ")}.
            </p>}
            {reading.value.verses.length > 0 && (
              <PassageVerses verses={reading.value.verses} bookNames={text.bookNames} language={edition.language}
                direction="ltr" redLetter={redLetter} followCrossReference={target => void navigate(contextUrl(edition.id, target))}
                selectedLabels={selection} onToggleSelection={toggleVerse} selectionActions={anchor && index === actionPassage ? {
                  address: anchor,
                  content: <div className="gospel-layout__selection" role="group" aria-label="Verse selection">
                    <ShareLinkButton path={`${parallelsPath}?${selectionQuery}`}
                      title={`${gospels[reference.book]} · ${episode.title} · ${parallelGospelsName}`} />
                    <button type="button" onClick={() => clearSelection(anchor)}>Clear selection</button>
                  </div>,
                } : undefined} />
            )}
          </> : <p>{reading && !reading.ok ? readerError(reading.status) : "This passage could not be loaded."}</p>}
      </div>;
    })}
  </div>;
}

function EpisodeReadings({ episode, onlyBook, edition, redLetter, selectedGospels, sharedAccount, sharedVerses }: {
  episode: Episode;
  onlyBook?: Gospel;
  edition: Edition;
  redLetter: boolean;
  selectedGospels: readonly Gospel[];
  sharedAccount?: string | null;
  sharedVerses?: readonly string[];
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [text, setText] = useState<EpisodeText | null>();

  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    let current = true;
    // Expand all opens the rows immediately. Fetch the text as each row approaches the viewport.
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      const requests = onlyBook ? episode.passages.filter(reference => reference.book === onlyBook) : episode.passages;
      void getPreviewEdition(edition.id).then(async catalog => {
        const entries = await Promise.all(requests.map(async range =>
          [readerLocation(range), await readGospelRange(catalog, range)] as const));
        if (current) setText({
          bookNames: catalog.bookNames,
          readings: new Map(entries),
        });
      }).catch(() => { if (current) setText(null); });
    }, { rootMargin: "240px 0px" });
    observer.observe(element);
    return () => {
      current = false;
      observer.disconnect();
    };
  }, [episode, onlyBook, edition.id]);

  return <div className={onlyBook ? undefined : "gospel-layout__grid"} ref={panel}>
    {(onlyBook ? [onlyBook] : books).map(book => {
      const references = episode.passages.filter(reference => reference.book === book);
      return references.length ? <Account references={references} text={text} edition={edition} redLetter={redLetter}
        key={book} episode={episode} shareQuery={gospelShareQuery(edition.id, selectedGospels, episode, book)}
        linkedVerses={book === sharedAccount ? sharedVerses : undefined} />
        : <div className="gospel-layout__blank" key={book} />;
    })}
  </div>;
}

function GospelFilterButton({ target, active }: { target: string; active: boolean }) {
  const label = active ? "Gospel filters and settings (filter active)" : "Gospel filters and settings";
  return <button type="button" className="gospel-layout__filter-button" popoverTarget={target}
    aria-label={label} title={label} data-active={active || undefined}>
    <NavigationIcon name="settings" />
  </button>;
}

export default function GospelParallelsLayout() {
  const [search, setSearch] = useSearchParams();
  const { state } = useLocation();
  const filterId = useId();
  const filterPanel = useRef<HTMLDivElement>(null);
  const filterHeadingId = filterId + "-heading";
  const episodeId = useId();
  const preferredEdition = usePreviewEdition();
  const linkedRef = search.get("ref");
  const reference = linkedRef ? parseReaderLocation(linkedRef) : null;
  const linkedEpisode = search.get("episode");
  const linkedAccount = search.get("account");
  const linkedVerses = search.getAll("verse");
  const initialId = episodes.find(item => item.id === linkedEpisode)?.id ?? episodes[episodeAt(reference)]?.id;
  const linkedEdition = search.get("edition");
  const edition = gospelEditions.find(item => item.id === linkedEdition)
    ?? gospelEditions.find(item => item.id === preferredEdition)
    ?? gospelEditions.find(item => item.id === "web")!;
  const [redLetter, changeRedLetter] = useRedLetterPreference();
  const supportsRedLetter = supportsWordsOfJesus(edition.id);
  const showRedLetter = supportsRedLetter && redLetter;
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set(initialId ? [initialId] : []));
  const [activeEpisodeId, setActiveEpisodeId] = useState(() => initialId ?? episodes[0]!.id);
  const [gospel, setGospel] = useState<Gospel>(() => books.find(book => book === linkedAccount)
    ?? books.find(book => book === reference?.book) ?? "MAT");
  const requestedGospels = search.getAll("gospel");
  const selectedGospels = books.filter(book => requestedGospels.includes(book));
  const matchingEpisodes = episodes.filter(item => selectedGospels.every(book =>
    item.passages.some(passage => passage.book === book)));
  const matchingIds = new Set(matchingEpisodes.map(item => item.id));
  const openCount = matchingEpisodes.filter(item => expanded.has(item.id)).length;
  const activeIndex = Math.max(0, matchingEpisodes.findIndex(item => item.id === activeEpisodeId));
  const episode = matchingEpisodes[activeIndex];
  const available = new Set(episode?.passages.map(passage => passage.book));
  const activeBook = available.has(gospel) ? gospel : episode?.passages[0]?.book ?? gospel;
  const shareQuery = gospelShareQuery(edition.id, selectedGospels, episode, episode && activeBook);
  const sharePath = `${parallelsPath}?${shareQuery}`;

  useEffect(() => {
    if (!initialId) return;
    const row = document.getElementById(`gospel-row-${initialId}`);
    if (row?.getClientRects().length) row.scrollIntoView({ block: "start" });
  }, [initialId]);

  function changeGospelFilter(book?: Gospel) {
    const next = new URLSearchParams(search);
    if (!book) next.delete("gospel");
    else if (selectedGospels.includes(book)) next.delete("gospel", book);
    else next.append("gospel", book);
    setSearch(next, { replace: true, preventScrollReset: true, state });
  }

  function changeEdition(id: string) {
    if (id === edition.id) return;
    const next = new URLSearchParams(search);
    next.set("edition", id);
    next.delete("verse");
    setSearch(next, { replace: true, preventScrollReset: true, state });
  }

  function toggleEpisode(id: string) {
    if (!expanded.has(id)) setActiveEpisodeId(id);
    setExpanded(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const comparison = <div className="gospel-layout">
    <div className="gospel-layout__controls">
      <div className="gospel-layout__edition">
        <TranslationPicker editions={gospelEditions} label="Bible edition" value={edition.id} onChange={changeEdition} />
      </div>
      <div className="gospel-layout__phone-controls">
        {episode && <div className="gospel-layout__episodes" role="group" aria-label="Episode navigation">
          <label htmlFor={episodeId}>Episode</label>
          <button type="button" className="gospel-layout__previous" aria-label="Previous episode" title="Previous episode"
            disabled={activeIndex === 0} onClick={() => setActiveEpisodeId(matchingEpisodes[activeIndex - 1]!.id)}>
            <NavigationIcon name="arrow-right" />
          </button>
          <select id={episodeId} value={episode.id} onChange={event => setActiveEpisodeId(event.currentTarget.value)}>
            {matchingEpisodes.map(item => <option value={item.id} key={item.id}>{item.title}</option>)}
          </select>
          <button type="button" aria-label="Next episode" title="Next episode" disabled={activeIndex === matchingEpisodes.length - 1}
            onClick={() => setActiveEpisodeId(matchingEpisodes[activeIndex + 1]!.id)}>
            <NavigationIcon name="arrow-right" />
          </button>
        </div>}
        <div className="gospel-layout__switch">
          <div className="gospel-layout__accounts" role="group" aria-label="Gospel account">
            {books.map(book => <button type="button" key={book} aria-pressed={activeBook === book}
              disabled={!available.has(book)} onClick={() => setGospel(book)}>
              {gospels[book]}
            </button>)}
          </div>
          <GospelFilterButton target={filterId} active={selectedGospels.length > 0} />
        </div>
      </div>
    </div>
    <div className="gospel-layout__desktop">
      <div className="gospel-layout__bar">
        <GospelFilterButton target={filterId} active={selectedGospels.length > 0} />
        <div className="gospel-layout__grid gospel-layout__columns" aria-hidden="true">
          {books.map(book => <span key={book}>{gospels[book]}</span>)}
        </div>
        <div className="gospel-layout__expand" role="group" aria-label="Matching Gospel episodes">
          <button type="button" aria-label="Expand all" title="Expand all" disabled={openCount === matchingEpisodes.length}
            onClick={() => setExpanded(current => new Set([...current, ...matchingIds]))}>
            <NavigationIcon name="chevron" /><NavigationIcon name="chevron" />
          </button>
          <button type="button" className="gospel-layout__collapse" aria-label="Collapse all" title="Collapse all"
            disabled={openCount === 0}
            onClick={() => setExpanded(current => new Set([...current].filter(id => !matchingIds.has(id))))}>
            <NavigationIcon name="chevron" /><NavigationIcon name="chevron" />
          </button>
        </div>
      </div>
      {matchingEpisodes.map(item => {
        const open = expanded.has(item.id);
        const panelId = `gospel-episode-${item.id}`;
        return <section className="gospel-layout__episode" id={`gospel-row-${item.id}`} key={item.id}>
          <h2><button type="button" className="gospel-layout__summary" aria-expanded={open} aria-controls={panelId}
            onClick={() => toggleEpisode(item.id)}>
            <NavigationIcon name="chevron" /><span>{item.title}</span>
          </button></h2>
          <div className="gospel-layout__episode-panel" id={panelId} hidden={!open}>
            {open && <EpisodeReadings key={edition.id} episode={item} edition={edition} redLetter={showRedLetter}
              selectedGospels={selectedGospels} sharedAccount={item.id === linkedEpisode ? linkedAccount : undefined}
              sharedVerses={linkedVerses} />}
          </div>
        </section>;
      })}
    </div>
    <div className="gospel-layout__phone">
      {episode && <>
        <h2>{episode.title}</h2>
        <EpisodeReadings key={`${edition.id}-${episode.id}-${activeBook}`} episode={episode} onlyBook={activeBook}
          edition={edition} redLetter={showRedLetter} selectedGospels={selectedGospels}
          sharedAccount={episode.id === linkedEpisode ? linkedAccount : undefined} sharedVerses={linkedVerses} />
      </>}
    </div>
    <div className="gospel-layout__filter" id={filterId} ref={filterPanel} popover="auto">
      <div className="modal-heading gospel-layout__filter-heading">
        <span id={filterHeadingId}>Filter episodes by Gospel</span>
        <ModalCloseButton label="Close Gospel filters and settings" onClose={() => filterPanel.current?.hidePopover()} />
      </div>
      <fieldset aria-labelledby={filterHeadingId}>
        {books.map(book => <label key={book}>
          <input type="checkbox" checked={selectedGospels.includes(book)} onChange={() => changeGospelFilter(book)} />
          {gospels[book]}
        </label>)}
      </fieldset>
      <div className="gospel-layout__filter-footer">
        <span role="status">{matchingEpisodes.length} matching {matchingEpisodes.length === 1 ? "episode" : "episodes"}</span>
        <button type="button" disabled={!selectedGospels.length} onClick={() => changeGospelFilter()}>Clear filter</button>
      </div>
      {supportsRedLetter && <div className="gospel-layout__reading-settings">
        <label>
          <input type="checkbox" checked={redLetter} onChange={event => changeRedLetter(event.currentTarget.checked)} />
          Highlight words of Jesus
        </label>
      </div>}
    </div>
    <p className="gospel-layout__source">
      Episode index by <Link to={sourcesPath}>{episodeIndex.source.name}</Link>
    </p>
  </div>;

  const shareTitle = episode ? `${episode.title} · ${parallelGospelsName}` : parallelGospelsName;
  return <>
    <PageHeading share={{ path: sharePath, title: shareTitle }}>{parallelGospelsName}</PageHeading>
    {comparison}
  </>;
}
