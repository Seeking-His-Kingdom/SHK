import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import episodeIndex from "../../data/gospel-parallels/gospel-parallels.v1.json";
import { ContextualLink } from "../ContextualLink";
import { NavigationIcon } from "../NavigationIcon";
import { TranslationPicker } from "../TranslationPicker";
import { currentSiteMap } from "../site-map/current";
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

function Account({ references, text, edition, redLetter }: {
  references: GospelPassage[];
  text: EpisodeText | null | undefined;
  edition: Edition;
  redLetter: boolean;
}) {
  const navigate = useNavigate();
  return <div className="gospel-layout__account">
    {references.map(reference => {
      const address = readerLocation(reference);
      const reading = text?.readings.get(address);
      return <div className="gospel-layout__passage" key={address}>
        <div className="gospel-layout__reference">
          <strong>{label(reference)}</strong>
          <ContextualLink to={contextUrl(edition.id, reference)} returnLabel="Gospel Parallels">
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
                direction="ltr" redLetter={redLetter} followCrossReference={target => void navigate(contextUrl(edition.id, target))} />
            )}
          </> : <p>{reading && !reading.ok ? readerError(reading.status) : "This passage could not be loaded."}</p>}
      </div>;
    })}
  </div>;
}

function EpisodeReadings({ episode, onlyBook, edition, redLetter }: {
  episode: Episode; onlyBook?: Gospel; edition: Edition; redLetter: boolean;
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
      return references.length ? <Account references={references} text={text} edition={edition} redLetter={redLetter} key={book} />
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
  const episodeId = useId();
  const preferredEdition = usePreviewEdition();
  const linkedRef = search.get("ref");
  const reference = linkedRef ? parseReaderLocation(linkedRef) : null;
  const initialEpisode = episodeAt(reference);
  const initialId = episodes[initialEpisode]?.id;
  const linkedEdition = search.get("edition");
  const edition = gospelEditions.find(item => item.id === linkedEdition)
    ?? gospelEditions.find(item => item.id === preferredEdition)
    ?? gospelEditions.find(item => item.id === "web")!;
  const [redLetter, changeRedLetter] = useRedLetterPreference();
  const supportsRedLetter = supportsWordsOfJesus(edition.id);
  const showRedLetter = supportsRedLetter && redLetter;
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set(initialId ? [initialId] : []));
  const [activeEpisodeId, setActiveEpisodeId] = useState(() => initialId ?? episodes[0]!.id);
  const [gospel, setGospel] = useState<Gospel>(() => books.find(book => book === reference?.book) ?? "MAT");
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
    const next = new URLSearchParams(search);
    next.set("edition", id);
    setSearch(next, { replace: true, preventScrollReset: true, state });
  }

  function toggleEpisode(id: string) {
    setExpanded(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return <div className="gospel-layout">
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
            {open && <EpisodeReadings key={edition.id} episode={item} edition={edition} redLetter={showRedLetter} />}
          </div>
        </section>;
      })}
    </div>
    <div className="gospel-layout__phone">
      {episode && <>
        <h2>{episode.title}</h2>
        <EpisodeReadings key={`${edition.id}-${episode.id}-${activeBook}`} episode={episode} onlyBook={activeBook}
          edition={edition} redLetter={showRedLetter} />
      </>}
    </div>
    <div className="gospel-layout__filter" id={filterId} popover="auto">
      <fieldset>
        <legend>Filter episodes by Gospel</legend>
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
}
