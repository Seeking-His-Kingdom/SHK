import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent, type MouseEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { useLocation, useSearchParams } from "react-router";
import { ContextualLink } from "../ContextualLink";
import { NavigationIcon } from "../NavigationIcon";
import { PageHeading } from "../PageHeading";
import { currentSiteMap } from "../site-map/current";
import { requireDestinationUrl } from "../site-map/projection";
import { getPreviewEdition, previewReaderHref } from "./preview";
import { parsePassageReference, type PassageReference } from "./preview-references";
import { readReaderPassages, readerLocation, passageRequest } from "./reader-location";
import {
  chapterPosition, comparisonEdition, connectionBooks, connectionBookNames, connectionChapterCount, connectionEdition, connectionEnds,
  connectionLabel, connectionOldChapters, connectionRevision, connectionsAt, connectionsInRange, parseConnectionReference,
  passagesInBibleOrder, type ChapterSpan, type TestamentConnection,
} from "./testament-connections-model";
import "./testament-connections.css";

const rememberedView = "shk.testament-connections.view.v1";
const connectionsPath = requireDestinationUrl(currentSiteMap, "testament-connections");
const pageSize = 12;
const arrowRepeatDelay = 650;
const arrowRepeatInterval = 120;
type ConnectionScope = "all" | "book" | "chapter" | "verse" | "range";
type ChapterRange = { from: PassageReference; to: PassageReference };
type ArrowHold = { pointerId: number; timer?: number; skipClick: boolean };
const firstChapter = { book: connectionBooks[0]!.id, chapter: "1" };
const lastBook = connectionBooks[connectionBooks.length - 1]!;
const lastChapter = { book: lastBook.id, chapter: String(lastBook.chapters[lastBook.chapters.length - 1]) };
const wholeBible = { from: firstChapter, to: lastChapter };

function bookChapters(book: typeof lastBook): ChapterRange {
  return {
    from: { book: book.id, chapter: String(book.chapters[0]) },
    to: { book: book.id, chapter: String(book.chapters[book.chapters.length - 1]) },
  };
}

function readRange(query: URLSearchParams): ChapterRange | undefined {
  const from = parseConnectionReference(query.get("from"));
  const to = parseConnectionReference(query.get("to"));
  if (!from || !to || from.verse || to.verse || chapterPosition(from) > chapterPosition(to)) return undefined;
  return { from, to };
}

function canRememberView(queryString: string) {
  const query = new URLSearchParams(queryString);
  return !!parseConnectionReference(query.get("ref")) || query.get("view") === "all" || query.get("scope") === "all" || !!readRange(query);
}

function rangeKey(range: ChapterRange) {
  return `${readerLocation(range.from)}–${readerLocation(range.to)}`;
}

function pairLabel(edge: TestamentConnection) {
  return passagesInBibleOrder(edge).map(connectionLabel).join(" ↔ ");
}

function pairKey(edge: TestamentConnection) {
  return passagesInBibleOrder(edge).map(readerLocation).join("~");
}

function RangePicker({ id, initial, onApply, onCancel }: {
  id: string;
  initial: ChapterRange;
  onApply: (range: ChapterRange) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [invalid, setInvalid] = useState(false);

  function update(boundary: keyof ChapterRange, chapter: PassageReference) {
    setDraft(current => ({ ...current, [boundary]: chapter }));
    setInvalid(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (chapterPosition(draft.from) > chapterPosition(draft.to)) {
      setInvalid(true);
      return;
    }
    onApply(draft);
  }

  return <form id={id} className="testament-connections__zoom" aria-label="Chapter range" onSubmit={submit}>
    <div className="testament-connections__bounds">
      {(["from", "to"] as const).map(boundary => {
        const label = boundary === "to" ? "To" : "From";
        const chapter = draft[boundary];
        const book = connectionBooks.find(book => book.id === chapter.book)!;
        return <fieldset key={boundary}>
          <legend>{label}</legend>
          <select aria-label={`${label} book`} value={book.id} onChange={event => {
            const nextBook = connectionBooks.find(book => book.id === event.target.value)!;
            update(boundary, bookChapters(nextBook)[boundary]);
          }}>
            {connectionBooks.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select>
          <select aria-label={`${label} chapter`} value={chapter.chapter}
            onChange={event => update(boundary, { book: book.id, chapter: event.target.value })}>
            {book.chapters.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </fieldset>;
      })}
    </div>
    {invalid && <p role="alert">Choose an end chapter at or after the start.</p>}
    <div className="testament-connections__actions">
      <button type="submit">Apply range</button>
      <button type="button" onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

function ArcMap({ edges, selected, range, span, onSelect }: {
  edges: readonly TestamentConnection[];
  selected: TestamentConnection | undefined;
  range?: ChapterRange;
  span?: ChapterSpan;
  onSelect: (edge: TestamentConnection) => void;
}) {
  const baseline = 120;
  const [hovered, setHovered] = useState<TestamentConnection>();
  const viewStart = span?.start ?? 0;
  const viewEnd = span ? span.end + 1 : connectionChapterCount;
  const outsideBefore = (endpoint: TestamentConnection["sourceExtent"]) => endpoint.end < viewStart;
  const outsideAfter = (endpoint: TestamentConnection["sourceExtent"]) => endpoint.start >= viewEnd;
  const endpoints = span ? edges.flatMap(edge => [edge.sourceExtent, edge.targetExtent]) : [];
  const leftInset = endpoints.some(outsideBefore) ? 8 : 0;
  const rightInset = endpoints.some(outsideAfter) ? 8 : 0;
  const plotStart = connectionChapterCount * leftInset / 100;
  const plotEnd = connectionChapterCount * (100 - rightInset) / 100;
  const x = (chapter: number) => plotStart + (chapter - viewStart) * (plotEnd - plotStart) / (viewEnd - viewStart);
  const partition = x(connectionOldChapters);
  const singleChapter = span && span.start === span.end;
  const outsidePassages = selected ? [
    { passage: selected.source, extent: selected.sourceExtent },
    { passage: selected.target, extent: selected.targetExtent },
  ].filter(({ extent }) => outsideBefore(extent) || outsideAfter(extent)) : [];
  const ordered = selected ? [...edges.filter(edge => edge !== selected), selected] : edges;
  return <div className="testament-map" data-dense={edges.length > 40 || undefined} onPointerLeave={() => setHovered(undefined)}>
    <svg viewBox={`0 0 ${connectionChapterCount} 128`} preserveAspectRatio="none" aria-hidden="true">
      <path className="testament-map__baseline" d={`M ${plotStart} ${baseline} H ${plotEnd}`} vectorEffect="non-scaling-stroke" />
      {viewStart < connectionOldChapters && connectionOldChapters < viewEnd &&
        <path className="testament-map__partition" d={`M ${partition} 0 V ${baseline}`} vectorEffect="non-scaling-stroke" />}
      {!!leftInset && <path className="testament-map__partition" d={`M ${plotStart} 0 V ${baseline}`} vectorEffect="non-scaling-stroke" />}
      {!!rightInset && <path className="testament-map__partition" d={`M ${plotEnd} 0 V ${baseline}`} vectorEffect="non-scaling-stroke" />}
      {ordered.map(edge => {
        const endpointX = (endpoint: TestamentConnection["sourceExtent"]) => outsideBefore(endpoint) ? 0
          : outsideAfter(endpoint) ? connectionChapterCount : x(Math.max(endpoint.start, viewStart) + 0.5);
        const from = endpointX(edge.sourceExtent);
        const to = endpointX(edge.targetExtent);
        const distance = Math.abs(to - from);
        const canonicalDistance = Math.abs(edge.sourceExtent.start - edge.targetExtent.start);
        const exitsRange = [from, to].filter(point => point === 0 || point === connectionChapterCount);
        const middle = (from + to) / 2;
        // Keep arcs with the same visible endpoints distinguishable by their original span.
        const heightDistance = exitsRange.length ? (distance + canonicalDistance) / 2 : distance;
        const high = baseline - (24 + 1.55 * Math.sqrt(heightDistance) + heightDistance / 18);
        const path = from === to ? `M ${from} ${baseline} c -22 -40 22 -40 0 0`
          : `M ${from} ${baseline} Q ${middle} ${high} ${to} ${baseline}`;
        const tone = Math.floor(canonicalDistance / 100) % 6;
        const isSelected = edge === selected;
        return <g key={edge.id} data-selected={isSelected || undefined} data-hovered={edge === hovered || undefined} data-tone={tone}>
          {isSelected && <path className="testament-map__selected-halo" d={path} vectorEffect="non-scaling-stroke" />}
          <path className="testament-map__stroke" data-outside={exitsRange.length > 0 || undefined} d={path} vectorEffect="non-scaling-stroke" />
          {isSelected ? [from, to].map((point, index) =>
            <path key={index} className="testament-map__tick" d={`M ${point} ${baseline - 5} v 11`} vectorEffect="non-scaling-stroke" />)
            : exitsRange.map(point =>
            <path key={point} className="testament-map__outside" d={`M ${point} ${baseline - 1} v 1`} vectorEffect="non-scaling-stroke" />)}
          <path className="testament-map__hit" d={path} vectorEffect="non-scaling-stroke" onClick={() => onSelect(edge)}
            onPointerEnter={event => { if (event.pointerType !== "touch") setHovered(edge); }}
            onPointerLeave={() => setHovered(undefined)} />
        </g>;
      })}
    </svg>
    {hovered && edges.includes(hovered) && <p className="testament-map__hover" aria-hidden="true">{pairLabel(hovered)}</p>}
    {range ? <div className="testament-map__axis testament-map__axis--zoomed" data-single={singleChapter || undefined}
      style={{ marginInlineStart: `${leftInset}%`, marginInlineEnd: `${rightInset}%` }}>
      <span>{connectionLabel(range.from)}</span>{!singleChapter && <span>{connectionLabel(range.to)}</span>}
    </div> : <div className="testament-map__axis" style={{ gridTemplateColumns: `minmax(0, ${connectionOldChapters}fr) minmax(0, ${connectionChapterCount - connectionOldChapters}fr)` }}>
      <span>Old Testament <small>{connectionOldChapters} chapters</small></span>
      <span><span className="testament-map__full-label">New Testament</span><abbr className="testament-map__short-label" title="New Testament">NT</abbr>
        <small>{connectionChapterCount - connectionOldChapters}<span className="testament-map__chapter-unit"> chapters</span></small></span>
    </div>}
    {outsidePassages.length > 0 && <div className="testament-map__outside-labels">
      {outsidePassages.map(({ passage, extent }) => {
        const before = outsideBefore(extent);
        return <p key={readerLocation(passage)} className="testament-connections__map-hint" data-side={before ? "before" : "after"}>
          <span aria-hidden="true">{before ? "← " : "→ "}</span> Outside zoom · <strong>{connectionLabel(passage)}</strong>
        </p>;
      })}
    </div>}
  </div>;
}

function PassagePreview({ passage }: { passage: PassageReference }) {
  const key = readerLocation(passage);
  const label = connectionLabel(passage);
  const readerLink = previewReaderHref(connectionEdition, passageRequest(passage));
  const [result, setResult] = useState<{ key: string; text: string | null }>();
  useEffect(() => {
    let active = true;
    const show = (text: string | null) => { if (active) setResult({ key, text }); };
    void getPreviewEdition(connectionEdition).then(async catalog => {
      if (catalog.lookup.revision !== connectionRevision) return null;
      const passage = parseConnectionReference(key);
      if (!passage) return null;
      const [reading] = await readReaderPassages(catalog, [passage]);
      if (!reading?.result.ok) return null;
      const verses = reading.result.value.filter(({ verse }) => verse.text);
      const text = verses.slice(0, 5).map(({ verse }) => verse.text).join(" ");
      return text && (text + (verses.length > 5 ? " …" : ""));
    }).then(text => show(text || null), () => show(null));
    return () => { active = false; };
  }, [key]);
  return <div className="testament-connections__preview-passage">
    <h3>{readerLink ? <ContextualLink to={readerLink} aria-label={`Read ${label} in Immersive Bible`}>{label}</ContextualLink> : label}</h3>
    <p aria-live="polite">{result?.key !== key ? "Loading passage…" : result.text || "This passage could not be previewed."}</p>
  </div>;
}

function ConnectionSlider({ edges, index, pair, onSelect }: {
  edges: readonly TestamentConnection[];
  index: number;
  pair: string;
  onSelect: (edge: TestamentConnection) => void;
}) {
  const id = useId();
  const last = edges.length - 1;
  const ticks = Math.min(last, 10);
  const hold = useRef<ArrowHold | null>(null);
  const stopRepeat = useCallback(() => window.clearTimeout(hold.current?.timer), []);

  useEffect(() => {
    window.addEventListener("blur", stopRepeat);
    return () => {
      stopRepeat();
      window.removeEventListener("blur", stopRepeat);
    };
  }, [edges, stopRepeat]);

  function startRepeat(event: PointerEvent<HTMLButtonElement>, direction: -1 | 1) {
    if (!event.isPrimary || event.button !== 0) return;
    stopRepeat();
    event.currentTarget.setPointerCapture(event.pointerId);
    const press: ArrowHold = { pointerId: event.pointerId, skipClick: false };
    hold.current = press;
    let next = index + direction;

    function repeat() {
      const edge = edges[next];
      if (!edge) return;
      press.skipClick = true;
      onSelect(edge);
      next += direction;
      if (edges[next]) press.timer = window.setTimeout(repeat, arrowRepeatInterval);
    }

    press.timer = window.setTimeout(repeat, arrowRepeatDelay);
  }

  function endRepeat(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerId === hold.current?.pointerId) stopRepeat();
  }

  function arrow(direction: -1 | 1) {
    return {
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => startRepeat(event, direction),
      onPointerUp: (event: PointerEvent<HTMLButtonElement>) => {
        endRepeat(event);
        const bounds = event.currentTarget.getBoundingClientRect();
        if (hold.current && (event.clientX < bounds.left || event.clientX > bounds.right
          || event.clientY < bounds.top || event.clientY > bounds.bottom)) hold.current.skipClick = true;
      },
      onPointerCancel: endRepeat,
      onLostPointerCapture: endRepeat,
      onContextMenu: (event: MouseEvent<HTMLButtonElement>) => event.preventDefault(),
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        const edge = edges[index + direction];
        if (edge && !(event.detail && hold.current?.skipClick)) onSelect(edge);
      },
    };
  }

  return <div className="testament-connections__slider">
    <div className="testament-connections__slider-label">
      <label htmlFor={last ? id : undefined}>Connection</label>
      <span>{index + 1} of {edges.length}</span>
    </div>
    <output htmlFor={last ? id : undefined}>{pair}</output>
    {last > 0 && <div className="testament-connections__slider-controls">
      <button type="button" aria-label="Previous connection" disabled={index === 0} {...arrow(-1)}>
        <NavigationIcon name="chevron" />
      </button>
      <div className="testament-connections__slider-track">
        <input id={id} type="range" min={0} max={last} step={1} value={index}
          aria-valuetext={`${index + 1} of ${edges.length}: ${pair}`}
          onChange={event => {
            stopRepeat();
            onSelect(edges[event.target.valueAsNumber]!);
          }} />
        <span className="testament-connections__slider-ticks" aria-hidden="true" style={{ backgroundSize: `${100 / ticks}% 100%` }} />
      </div>
      <button type="button" aria-label="Next connection" disabled={index === last} {...arrow(1)}>
        <NavigationIcon name="chevron" />
      </button>
    </div>}
  </div>;
}

function ConnectionBrowser({ passage, book, scope, range, linkedPair, heading, controls, onScope, onRange, onFollow, onBack }: {
  passage: PassageReference | null;
  book: typeof lastBook;
  scope: ConnectionScope;
  range?: ChapterRange;
  linkedPair: string | null;
  heading: Ref<HTMLHeadingElement>;
  controls: ReactNode;
  onScope: (scope: ConnectionScope) => void;
  onRange: (range: ChapterRange) => void;
  onFollow: (passage: PassageReference) => void;
  onBack?: () => void;
}) {
  const [selections, setSelections] = useState<Partial<Record<ConnectionScope, string>>>({});
  const [rangeSelection, setRangeSelection] = useState<{ key: string; edge: string }>();
  const [editingRange, setEditingRange] = useState(false);
  const rangeFormId = useId();
  const rangeButton = useRef<HTMLButtonElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const { view, edges, span, focus } = useMemo(() => {
    const view = scope === "range" ? range : scope === "book" ? bookChapters(book) : undefined;
    const span = view && { start: chapterPosition(view.from), end: chapterPosition(view.to) };
    const focus = scope === "verse" ? passage : scope === "chapter" && passage ? { book: passage.book, chapter: passage.chapter } : null;
    const anchored = connectionsAt(focus);
    return { view, edges: span ? connectionsInRange(anchored, span) : anchored, span, focus };
  }, [book, passage, range, scope]);
  const zoomKey = scope === "range" && range ? rangeKey(range) : undefined;
  const [sharedView] = useState(() => ({ scope, zoomKey, pair: linkedPair }));
  const saved = zoomKey ? (rangeSelection?.key === zoomKey ? rangeSelection.edge : undefined) : selections[scope];
  const sharedPair = sharedView.scope === scope && sharedView.zoomKey === zoomKey ? sharedView.pair : null;
  const selectedIndex = Math.max(0, saved
    ? edges.findIndex(edge => edge.id === saved)
    : sharedPair ? edges.findIndex(edge => pairKey(edge) === sharedPair) : -1);
  const selected = edges[selectedIndex];
  const pair = selected && passagesInBibleOrder(selected);
  const destination = selected && connectionEnds(selected, focus, span)[1];
  const pages = Math.ceil(edges.length / pageSize);
  const page = Math.floor(selectedIndex / pageSize);
  const currentChapter = passage && { book: passage.book, chapter: passage.chapter };
  const initialRange = range ?? view ?? (currentChapter ? { from: currentChapter, to: currentChapter } : wholeBible);
  const shareQuery = new URLSearchParams({ scope });
  if (passage) shareQuery.set("ref", readerLocation(passage));
  if (scope === "range" && range) {
    shareQuery.set("from", readerLocation(range.from));
    shareQuery.set("to", readerLocation(range.to));
  }
  if (selected) shareQuery.set("connection", pairKey(selected));
  const sharePath = `${connectionsPath}?${shareQuery}`;

  function select(edge: TestamentConnection) {
    if (zoomKey) setRangeSelection({ key: zoomKey, edge: edge.id });
    else setSelections(previous => ({ ...previous, [scope]: edge.id }));
  }

  function applyRange(chapters: ChapterRange) {
    const key = rangeKey(chapters);
    if (selected) {
      if (key === rangeKey(wholeBible)) setSelections(previous => ({ ...previous, all: selected.id }));
      else setRangeSelection({ key, edge: selected.id });
    }
    closeRangeForm();
    onRange(chapters);
  }

  function closeRangeForm() {
    setEditingRange(false);
    (editButton.current ?? rangeButton.current)?.focus();
  }

  function changeScope(next: ConnectionScope) {
    if (next === "range" && !range) {
      setEditingRange(open => !open);
      return;
    }
    setEditingRange(false);
    onScope(next);
  }

  const map = <section className="testament-connections" aria-label="Explore Scripture connections">
    {controls}
    <header className="testament-connections__map-header">
      <h2 ref={heading} tabIndex={-1}>{focus ? connectionLabel(focus) : scope === "book" ? book.name : view ? "Connections in range" : "All connections"}</h2>
      <div className="testament-connections__map-controls">
        <div className="testament-connections__scope" role="group" aria-label="Connections to show">
          <button type="button" aria-pressed={scope === "all"} onClick={() => changeScope("all")}>All</button>
          {passage && <button type="button" aria-pressed={scope === "book"} onClick={() => changeScope("book")}>Book</button>}
          {passage && <button type="button" aria-pressed={scope === "chapter"} onClick={() => changeScope("chapter")}>Chapter</button>}
          {passage?.verse && <button type="button" aria-pressed={scope === "verse"} onClick={() => changeScope("verse")}>Verse</button>}
          <button ref={rangeButton} type="button" aria-pressed={scope === "range"} onClick={() => changeScope("range")}
            aria-expanded={!range ? editingRange : undefined} aria-controls={editingRange && !range ? rangeFormId : undefined}>Range</button>
        </div>
        {scope === "range" && <button ref={editButton} type="button" aria-expanded={editingRange}
          aria-controls={editingRange ? rangeFormId : undefined} onClick={() => setEditingRange(open => !open)}>Edit range</button>}
      </div>
    </header>
    {editingRange && <RangePicker key={rangeKey(initialRange)} id={rangeFormId} initial={initialRange} onApply={applyRange} onCancel={closeRangeForm} />}
    <p className="testament-connections__map-note">
      <span>{edges.length} {edges.length === 1 ? "connection" : "connections"}</span>
      {(scope === "all" || scope === "range") && passage && <span>Current passage: {connectionLabel(passage)}</span>}
    </p>
    <ArcMap edges={edges} selected={selected} range={view} span={span} onSelect={select} />
    {selected && <ConnectionSlider edges={edges} index={selectedIndex} pair={pairLabel(selected)} onSelect={select} />}
    {edges.length === 0 ? <p className="testament-connections__empty" role="status">No WEB connections for this selection.</p>
      : <div className="testament-connections__details">
        {pair && destination && <section className="testament-connections__preview" aria-label="Connected passages preview">
          <p className="testament-connections__edition">World English Bible</p>
          <PassagePreview passage={pair[0]} />
          <PassagePreview passage={pair[1]} />
          <div className="testament-connections__actions">
            <button type="button" onClick={() => onFollow(destination)}>Follow to {connectionLabel(destination)} <NavigationIcon name="connections" /></button>
          </div>
        </section>}
        <div>
          <ol className="testament-connections__list" aria-label="Connected passages">
            {edges.slice(page * pageSize, (page + 1) * pageSize).map(edge => {
              return <li key={edge.id}>
                <button type="button" aria-pressed={edge === selected} onClick={() => select(edge)}>
                  {pairLabel(edge)}
                </button>
              </li>;
            })}
          </ol>
          {pages > 1 && <nav className="testament-connections__pages" aria-label="Connection pages">
            <button type="button" aria-label="Previous page" onClick={() => select(edges[(page - 1) * pageSize]!)} disabled={page === 0}>Previous</button>
            <span aria-live="polite">{page + 1} of {pages}</span>
            <button type="button" aria-label="Next page" onClick={() => select(edges[(page + 1) * pageSize]!)} disabled={page + 1 === pages}>Next</button>
          </nav>}
        </div>
      </div>}
    {onBack && <button className="testament-connections__trail" type="button" onClick={onBack}>Back one connection</button>}
    <p className="testament-connections__source">Cross-Testament references from the World English Bible source notes.</p>
  </section>;

  const shareTitle = selected ? `${pairLabel(selected)} · Testament Connections` : "Testament Connections";
  return <>
    <PageHeading share={{ path: sharePath, title: shareTitle }}>Testament Connections</PageHeading>
    {map}
  </>;
}

export default function TestamentConnectionsLayout() {
  const [search, setSearch] = useSearchParams();
  const location = useLocation();
  const lookupId = useId();
  const [input, setInput] = useState<{ key: string; value: string; invalid?: boolean }>();
  const [trail, setTrail] = useState<string[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);
  const requested = search.get("ref");
  const linkedPair = search.get("connection");
  const passage = useMemo(() => parseConnectionReference(requested), [requested]);
  const range = useMemo(() => readRange(search), [search]);
  const requestedScope = search.get("scope");
  const legacyAll = search.get("view") === "all";
  let scope: ConnectionScope = "all";
  if (range && (requestedScope === "range" || (legacyAll && requestedScope !== "all"))) scope = "range";
  else if (passage && !legacyAll && requestedScope !== "all") {
    scope = requestedScope === "book" ? "book" : requestedScope === "chapter" || !passage.verse ? "chapter" : "verse";
  }
  const sourceNumbering = comparisonEdition(search.get("numbering"));
  const book = connectionBooks.find(({ id }) => id === passage?.book) ?? connectionBooks[0]!;
  const locationKey = location.search;

  useEffect(() => {
    if (!moveFocus.current) return;
    heading.current?.focus({ preventScroll: true });
    moveFocus.current = false;
  }, [locationKey]);

  useEffect(() => {
    if (locationKey) {
      if (canRememberView(locationKey)) {
        try { localStorage.setItem(rememberedView, locationKey); } catch { /* optional preference */ }
      }
      return;
    }
    try {
      const saved = localStorage.getItem(rememberedView);
      if (saved && canRememberView(saved)) {
        setSearch(saved, { replace: true, state: location.state });
      }
    } catch { /* the unfiltered view remains available */ }
  }, [locationKey, location.state, setSearch]);

  function changeView(next: URLSearchParams) {
    if (locationKey !== "?" + next) moveFocus.current = true;
    setSearch(next, { replace: true, state: location.state, preventScrollReset: true });
  }

  function browse(target: PassageReference, scope?: "book") {
    const next = new URLSearchParams({ ref: readerLocation(target) });
    if (scope) next.set("scope", scope);
    if (range) {
      next.set("from", readerLocation(range.from));
      next.set("to", readerLocation(range.to));
    }
    changeView(next);
  }

  function changeScope(mode: ConnectionScope) {
    const next = new URLSearchParams(search);
    next.delete("view");
    next.set("scope", mode);
    changeView(next);
  }

  function changeRange(nextRange: ChapterRange) {
    const next = new URLSearchParams(search);
    next.delete("view");
    if (rangeKey(nextRange) !== rangeKey(wholeBible)) {
      next.set("scope", "range");
      next.set("from", readerLocation(nextRange.from));
      next.set("to", readerLocation(nextRange.to));
    } else {
      next.set("scope", "all");
      next.delete("from");
      next.delete("to");
    }
    changeView(next);
  }

  function searchReference(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = input?.key === locationKey ? input.value.trim() : "";
    const bookMatch = connectionBooks.find(({ id, name }) => [id, name].some(label => label.toLowerCase() === value.toLowerCase()));
    if (bookMatch) {
      setTrail([]);
      browse(bookChapters(bookMatch).from, "book");
      return;
    }
    const fromLabel = parsePassageReference(value, connectionBookNames);
    const match = parseConnectionReference(fromLabel ? readerLocation(fromLabel) : value);
    if (!match) {
      setInput({ key: locationKey, value, invalid: true });
      return;
    }
    setTrail([]);
    browse(match);
  }

  const controls = <>
    <div className="testament-connections__controls">
      <form onSubmit={searchReference}>
        <label htmlFor={lookupId}>Find a passage</label>
        <div className="testament-connections__search">
          <input id={lookupId} placeholder="John 1:23, Mark 1, or Isaiah"
            value={input?.key === locationKey ? input.value : ""}
            aria-invalid={input?.key === locationKey && input.invalid || undefined}
            onChange={event => setInput({ key: locationKey, value: event.target.value })} />
          <button type="submit">Search</button>
        </div>
        {input?.key === locationKey && input.invalid && <p role="alert">Enter a Bible book, chapter, or verse.</p>}
        {!!requested && !passage && <p role="status">That starting passage is unavailable. Browse the map or choose another passage.</p>}
      </form>
      <div className="testament-connections__pickers">
        <label>Book <select value={passage?.book ?? ""} onChange={event => {
          if (!event.target.value) return;
          const picked = connectionBooks.find(item => item.id === event.target.value);
          if (picked) { setTrail([]); browse(bookChapters(picked).from, "book"); }
        }}>
          <option value="" disabled>Choose a book</option>
          {connectionBooks.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <label>Chapter <select disabled={!passage} value={passage?.chapter ?? ""}
          onChange={event => { setTrail([]); browse({ book: book.id, chapter: event.target.value }); }}>
          <option value="" disabled>—</option>
          {book.chapters.map(number => <option key={number} value={number}>{number}</option>)}
        </select></label>
      </div>
    </div>
    {sourceNumbering && <p className="testament-connections__source">
      Opened at the same verse number in WEB. Numbering can differ from {sourceNumbering}.
    </p>}
  </>;

  return <ConnectionBrowser key={`${passage ? readerLocation(passage) : "all"}:${linkedPair ?? ""}`} passage={passage}
      book={book} scope={scope} range={range} linkedPair={linkedPair} heading={heading}
      controls={controls}
      onScope={changeScope} onRange={changeRange}
      onFollow={target => {
        if (passage && readerLocation(passage) === readerLocation(target)) return;
        setTrail(previous => [...previous.slice(-39), locationKey || "?view=all"]);
        browse(target);
      }}
      onBack={trail.length ? () => {
        moveFocus.current = true;
        setSearch(trail[trail.length - 1]!, { replace: true, state: location.state, preventScrollReset: true });
        setTrail(previous => previous.slice(0, -1));
      } : undefined} />;
}
