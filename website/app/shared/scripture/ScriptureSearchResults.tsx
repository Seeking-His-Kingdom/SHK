import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPath, Link, useLocation, useNavigate, useNavigationType } from "react-router";
import { isPlainLinkClick, rememberContextualScroll, takeContextualScroll } from "../ContextualLink";
import { PageHeading } from "../PageHeading";
import { bibleBookSections } from "./book-catalog";
import { displayPassage } from "./PassageBookOptions";
import { getKjvSearchCorpus, previewReaderHref } from "./preview";
import { parseReaderLocation, passageRequest } from "./reader-location";
import { hasScriptureSearchWords, searchScriptureText, type ScriptureSearchHit } from "./scripture-text-search";

export const scriptureQueryParam = "q";
const pageSize = 25;
const catalog = { bookNames: new Map<string, string>(bibleBookSections.flatMap(({ books }) => books.map(({ id, name }) => [id, name] as const))) };
const formatCount = new Intl.NumberFormat("en-US");

export function scriptureWordingSearch(query: string, page = 1) {
  const params = new URLSearchParams({ [scriptureQueryParam]: query });
  if (page > 1) params.set("page", String(page));
  return "?" + params;
}

function WordingSearchForm({ query, onSearch }: { query: string; onSearch: (next: string) => void }) {
  const [text, setText] = useState(query);
  const [message, setMessage] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasScriptureSearchWords(text)) return setMessage("Enter a word or phrase to search.");
    setMessage("");
    onSearch(text.trim());
  }

  return <form className="reader__word-search-form" role="search" aria-label="Search KJV Scripture" onSubmit={submit}>
    <label>Word or phrase <span>King James Version (KJV)</span>
      <input type="search" autoComplete="off" placeholder="In the beginning" value={text}
        onChange={event => { setText(event.currentTarget.value); setMessage(""); }} />
    </label>
    <button type="submit">Search KJV</button>
    {message && <p role="status">{message}</p>}
  </form>;
}

function HighlightedVerse({ text, matches }: Pick<ScriptureSearchHit, "text" | "matches">) {
  const ranges: { start: number; end: number }[] = [];
  for (const match of matches) {
    const previous = ranges.at(-1);
    if (previous && match.start <= previous.end) previous.end = Math.max(previous.end, match.end);
    else ranges.push({ ...match });
  }
  return <p>{ranges.map(({ start, end }, index) => <span key={start}>
    {text.slice(ranges[index - 1]?.end ?? 0, start)}<mark>{text.slice(start, end)}</mark>
  </span>)}{text.slice(ranges.at(-1)?.end ?? 0)}</p>;
}

export function ScriptureSearchResults() {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const params = new URLSearchParams(location.search);
  const query = (params.get(scriptureQueryParam) ?? "").trim();
  const validQuery = hasScriptureSearchWords(query);
  const requestedPage = Number(params.get("page"));
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{ query: string; attempt: number; hits: ScriptureSearchHit[] | null }>();
  const resultsHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!validQuery) return;
    let current = true;
    void getKjvSearchCorpus().then(corpus => {
      if (current) setResponse({ query, attempt, hits: searchScriptureText(corpus, query) });
    }).catch(() => {
      if (current) setResponse({ query, attempt, hits: null });
    });
    return () => { current = false; };
  }, [query, validQuery, attempt]);

  const hits = response?.query === query && response.attempt === attempt ? response.hits : undefined;
  const pageCount = Math.max(1, Math.ceil((hits?.length ?? 0) / pageSize));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, pageCount) : 1;
  const start = (page - 1) * pageSize;
  const results = hits?.slice(start, start + pageSize);

  useEffect(() => {
    if (!hits) return;
    if (navigationType === "POP") {
      const savedPosition = takeContextualScroll(location.key);
      if (savedPosition !== undefined) {
        window.scrollTo({ top: savedPosition, behavior: "instant" });
        return;
      }
    }
    resultsHeading.current?.focus({ preventScroll: true });
  }, [hits, location.key, navigationType]);

  function show(next: string, nextPage?: number) {
    const search = scriptureWordingSearch(next, nextPage);
    if (search !== location.search) void navigate({ pathname: location.pathname, search }, { replace: true, state: location.state });
  }

  return <>
    <PageHeading parent={{ to: location.pathname, title: "Immersive Bible" }}>Search Scripture</PageHeading>
    <section className="reader reader__word-search" aria-label="KJV search results">
      <WordingSearchForm key={query} query={query} onSearch={next => show(next)} />
      {!validQuery ? <p role="status">Enter a word or phrase to search the KJV.</p>
        : hits === undefined ? <p role="status">Searching the KJV…</p>
        : hits === null ? <div className="reader__word-search-status">
          <p role="status">The KJV search data couldn’t be loaded.</p>
          <button type="button" onClick={() => setAttempt(value => value + 1)}>Retry</button>
        </div>
        : !hits.length ? <p role="status">No KJV verses found for “{query}”.</p>
        : <>
          <h2 tabIndex={-1} ref={resultsHeading} className="reader__word-search-count">
            {formatCount.format(hits.length)} {hits.length === 1 ? "verse" : "verses"} found
          </h2>
          <ul className="reader__word-search-results">
            {results?.map(hit => {
              const reference = parseReaderLocation(hit.reference);
              const path = reference && previewReaderHref(hit.edition, passageRequest(reference));
              const label = reference ? displayPassage(reference, catalog) : hit.reference;
              return <li key={hit.reference}>
                <h3>{path ? <Link to={path} state={{ contextualOrigin: { to: createPath(location), title: "search results" } }}
                  onClick={event => { if (isPlainLinkClick(event)) rememberContextualScroll(location.key); }}>{label}</Link> : label}</h3>
                <HighlightedVerse text={hit.text} matches={hit.matches} />
              </li>;
            })}
          </ul>
          {pageCount > 1 && <nav className="reader__chapter-nav reader__word-search-pages" aria-label="Search result pages">
            <button type="button" disabled={page === 1} onClick={() => show(query, page - 1)}>Previous</button>
            <span>Page {formatCount.format(page)} of {formatCount.format(pageCount)}</span>
            <button type="button" disabled={page === pageCount} onClick={() => show(query, page + 1)}>Next</button>
          </nav>}
        </>}
    </section>
  </>;
}
