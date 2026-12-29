import { useEffect, useId, useRef, useState, type FormEvent, type Ref } from "react";
import { useLocation, useSearchParams } from "react-router";
import { ContextualLink } from "../ContextualLink";
import { NavigationIcon } from "../NavigationIcon";
import { getPreviewEdition, previewReaderHref } from "./preview";
import { parsePassageReference, type PassageReference } from "./preview-references";
import { readReaderPassages, readerLocation, passageRequest } from "./reader-location";
import {
  chapterPosition, comparisonEdition, connectionBooks, connectionBookNames, connectionChapterCount, connectionEdition, connectionEnds,
  connectionLabel, connectionOldChapters, connectionRevision, connectionsAt, parseConnectionReference, type TestamentConnection,
} from "./testament-connections-model";
import "./testament-connections.css";

const rememberedView = "shk.testament-connections.view.v1";
const pageSize = 12;
type ConnectionScope = "all" | "chapter" | "verse";
type ScopeSelection = { edge?: string; page: number };

function ArcMap({ edges, selected, onSelect }: {
  edges: readonly TestamentConnection[];
  selected: TestamentConnection | undefined;
  onSelect: (edge: TestamentConnection) => void;
}) {
  const baseline = 120;
  const ordered = selected ? [...edges.filter(edge => edge !== selected), selected] : edges;
  return <div className="testament-map" data-dense={edges.length > 40 || undefined}>
    <svg viewBox={`0 0 ${connectionChapterCount} 126`} preserveAspectRatio="none" aria-hidden="true">
      <path className="testament-map__partition" d={`M ${connectionOldChapters} 0 V ${baseline}`} vectorEffect="non-scaling-stroke" />
      {ordered.map(edge => {
        const from = chapterPosition(edge.source) + 0.5;
        const to = chapterPosition(edge.target) + 0.5;
        const span = Math.abs(to - from);
        const middle = (from + to) / 2;
        const high = baseline - (24 + 1.55 * Math.sqrt(span) + span / 18);
        const path = from === to ? `M ${from} ${baseline} c -22 -40 22 -40 0 0`
          : `M ${from} ${baseline} Q ${middle} ${high} ${to} ${baseline}`;
        return <g key={edge.id} data-selected={edge === selected || undefined} data-tone={Math.floor(span / 100) % 6}>
          <path className="testament-map__stroke" d={path} vectorEffect="non-scaling-stroke" />
          <path className="testament-map__hit" d={path} vectorEffect="non-scaling-stroke" onClick={() => onSelect(edge)} />
        </g>;
      })}
    </svg>
    <div className="testament-map__axis" style={{ gridTemplateColumns: `minmax(0, ${connectionOldChapters}fr) minmax(0, ${connectionChapterCount - connectionOldChapters}fr)` }}>
      <span>Old Testament <small>{connectionOldChapters} chapters</small></span>
      <span><span className="testament-map__full-label">New Testament</span><abbr className="testament-map__short-label" title="New Testament">NT</abbr>
        <small>{connectionChapterCount - connectionOldChapters}<span className="testament-map__chapter-unit"> chapters</span></small></span>
    </div>
  </div>;
}

function PassagePreview({ destination }: { destination: PassageReference }) {
  const key = readerLocation(destination);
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
  return <p aria-live="polite">{result?.key !== key ? "Loading passage…" : result.text || "This passage could not be previewed."}</p>;
}

function ConnectionBrowser({ passage, scope, heading, onScope, onFollow, onBack }: {
  passage: PassageReference | null;
  scope: ConnectionScope;
  heading: Ref<HTMLHeadingElement>;
  onScope: (scope: ConnectionScope) => void;
  onFollow: (passage: PassageReference) => void;
  onBack?: () => void;
}) {
  const [selections, setSelections] = useState<Partial<Record<ConnectionScope, ScopeSelection>>>({});
  const saved = selections[scope];
  const focus = scope === "all" ? null : scope === "chapter" && passage ? { book: passage.book, chapter: passage.chapter } : passage;
  const edges = connectionsAt(focus);
  const selected = edges.find(edge => edge.id === saved?.edge) ?? edges[0];
  const destination = selected ? connectionEnds(selected, focus)[1] : null;
  const readerLink = destination && previewReaderHref(connectionEdition, passageRequest(destination));
  const pages = Math.ceil(edges.length / pageSize);
  const page = Math.max(0, Math.min(saved?.page ?? 0, pages - 1));

  function select(edge: TestamentConnection) {
    setSelections(previous => ({ ...previous, [scope]: { edge: edge.id, page: Math.floor(edges.indexOf(edge) / pageSize) } }));
  }

  function showPage(next: number) {
    setSelections(previous => ({ ...previous, [scope]: { edge: edges[next * pageSize]?.id, page: next } }));
  }

  return <>
    <header className="testament-connections__map-header">
      <h2 ref={heading} tabIndex={-1}>{focus ? connectionLabel(focus) : "All connections"}</h2>
      <div className="testament-connections__scope" role="group" aria-label="Connections to show">
        <button type="button" aria-pressed={scope === "all"} onClick={() => onScope("all")}>All</button>
        {passage && <button type="button" aria-pressed={scope === "chapter"} onClick={() => onScope("chapter")}>Chapter</button>}
        {passage?.verse && <button type="button" aria-pressed={scope === "verse"} onClick={() => onScope("verse")}>Verse</button>}
      </div>
    </header>
    <p className="testament-connections__map-note">
      <span>{edges.length} {edges.length === 1 ? "connection" : "connections"}</span>
      {scope === "all" && passage && <span>Current passage: {connectionLabel(passage)}</span>}
    </p>
    <p className="testament-connections__map-hint">Pick an arc or a reference to preview the passage it connects to.</p>
    <ArcMap edges={edges} selected={selected} onSelect={select} />
    {edges.length === 0 ? <p className="testament-connections__empty" role="status">No WEB connections for this selection.</p>
      : <div className="testament-connections__details">
        <div>
          <ol className="testament-connections__list" aria-label="Connected passages">
            {edges.slice(page * pageSize, (page + 1) * pageSize).map(edge => {
              const [from, to] = connectionEnds(edge, focus);
              return <li key={edge.id}>
                <button type="button" aria-pressed={edge === selected} onClick={() => select(edge)}>
                  {focus?.verse ? connectionLabel(to) : <>{connectionLabel(from)} <span aria-hidden="true">↔</span> {connectionLabel(to)}</>}
                </button>
              </li>;
            })}
          </ol>
          {pages > 1 && <nav className="testament-connections__pages" aria-label="Connection pages">
            <button type="button" onClick={() => showPage(page - 1)} disabled={page === 0}>Previous</button>
            <span aria-live="polite">{page + 1} of {pages}</span>
            <button type="button" onClick={() => showPage(page + 1)} disabled={page + 1 === pages}>Next</button>
          </nav>}
        </div>
        {destination && <section className="testament-connections__preview" aria-label="Connected passage preview">
          <p className="testament-connections__edition">World English Bible</p>
          <h3>{connectionLabel(destination)}</h3>
          <PassagePreview destination={destination} />
          <div className="testament-connections__actions">
            <button type="button" onClick={() => onFollow(destination)}>Follow connection <NavigationIcon name="connections" /></button>
            {readerLink && <ContextualLink to={readerLink}>Read in Immersive Bible</ContextualLink>}
          </div>
        </section>}
      </div>}
    {onBack && <button className="testament-connections__trail" type="button" onClick={onBack}>Back one connection</button>}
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
  const passage = parseConnectionReference(requested);
  const scope = !passage || search.get("view") === "all" ? "all" : search.get("scope") === "chapter" || !passage.verse ? "chapter" : "verse";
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
      if (parseConnectionReference(new URLSearchParams(locationKey).get("ref")) || locationKey === "?view=all") {
        try { localStorage.setItem(rememberedView, locationKey); } catch { /* optional preference */ }
      }
      return;
    }
    try {
      const saved = localStorage.getItem(rememberedView);
      if (saved && parseConnectionReference(new URLSearchParams(saved).get("ref"))) {
        setSearch(saved, { replace: true, state: location.state });
      }
    } catch { /* the unfiltered view remains available */ }
  }, [locationKey, location.state, setSearch]);

  function changeView(next: URLSearchParams) {
    if (locationKey !== "?" + next) moveFocus.current = true;
    setSearch(next, { replace: true, state: location.state, preventScrollReset: true });
  }

  function browse(target: PassageReference) {
    changeView(new URLSearchParams({ ref: readerLocation(target) }));
  }

  function changeScope(mode: ConnectionScope) {
    const next = new URLSearchParams(search);
    if (mode === "all") next.set("view", "all");
    else {
      next.delete("view");
      if (mode === "chapter" && passage?.verse) next.set("scope", mode);
      else next.delete("scope");
    }
    changeView(next);
  }

  function searchReference(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = input?.key === locationKey ? input.value.trim() : "";
    const fromLabel = parsePassageReference(value, connectionBookNames);
    const match = parseConnectionReference(fromLabel ? readerLocation(fromLabel) : value);
    if (!match) {
      setInput({ key: locationKey, value, invalid: true });
      return;
    }
    setTrail([]);
    browse(match);
  }

  return <section className="testament-connections" aria-label="Explore Scripture connections">
    <div className="testament-connections__controls">
      <form onSubmit={searchReference}>
        <label htmlFor={lookupId}>Find a passage</label>
        <div className="testament-connections__search">
          <input id={lookupId} placeholder="John 1:23 or Mark 1"
            value={input?.key === locationKey ? input.value : ""}
            aria-invalid={input?.key === locationKey && input.invalid || undefined}
            onChange={event => setInput({ key: locationKey, value: event.target.value })} />
          <button type="submit">Search</button>
        </div>
        {input?.key === locationKey && input.invalid && <p role="alert">Enter a Bible book and chapter or verse.</p>}
        {!!requested && !passage && <p role="status">That starting passage is unavailable. Browse the map or choose another passage.</p>}
      </form>
      <div className="testament-connections__pickers">
        <label>Book <select value={passage?.book ?? ""} onChange={event => {
          if (!event.target.value) return;
          const picked = connectionBooks.find(item => item.id === event.target.value);
          if (picked?.chapters[0]) { setTrail([]); browse({ book: picked.id, chapter: String(picked.chapters[0]) }); }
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
    <ConnectionBrowser key={passage ? readerLocation(passage) : "all"} passage={passage} scope={scope} heading={heading}
      onScope={changeScope}
      onFollow={target => {
        if (passage && readerLocation(passage) === readerLocation(target)) return;
        setTrail(previous => [...previous.slice(-39), locationKey || "?view=all"]);
        browse(target);
      }}
      onBack={trail.length ? () => {
        moveFocus.current = true;
        setSearch(trail[trail.length - 1]!, { replace: true, state: location.state, preventScrollReset: true });
        setTrail(previous => previous.slice(0, -1));
      } : undefined} />
    <p className="testament-connections__source">Cross-Testament references from the World English Bible source notes.</p>
  </section>;
}
