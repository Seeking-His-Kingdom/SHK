import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { useExcerptSelection } from "./VerseSelection";
import { displayPassage, type PassageCatalog } from "./PassageBookOptions";
import { getKjvSearchCorpus, getPreviewEdition, previewReaderHref } from "./preview";
import { excerptVerse, parseReaderLocation, passageRequest } from "./reader-location";
import { searchScriptureText, type ScriptureSearchHit } from "./scripture-text-search";

export const scriptureQueryParam = "q";
const pageSize = 25;
const formatCount = new Intl.NumberFormat("en-US");

export function withoutScriptureSearch(search: string) {
  const params = new URLSearchParams(search);
  if (!params.has(scriptureQueryParam)) return search;
  params.delete(scriptureQueryParam);
  params.delete("page");
  return params.size ? "?" + params : "";
}

function HighlightedVerse({ text, matches }: Pick<ScriptureSearchHit, "text" | "matches">) {
  const ranges: { start: number; end: number }[] = [];
  for (const match of matches) {
    const previous = ranges.at(-1);
    if (previous && match.start <= previous.end) previous.end = Math.max(previous.end, match.end);
    else ranges.push({ ...match });
  }
  return <>{ranges.map(({ start, end }, index) => <span key={start}>
    {text.slice(ranges[index - 1]?.end ?? 0, start)}<mark>{text.slice(start, end)}</mark>
  </span>)}{text.slice(ranges.at(-1)?.end ?? 0)}</>;
}

function SearchHits({ hits, catalog, returnTo }: {
  hits: readonly ScriptureSearchHit[];
  catalog: PassageCatalog;
  returnTo: string;
}) {
  const verses = hits.map(hit => excerptVerse(hit.reference, hit.text));
  const renderVerse = useExcerptSelection(verses, catalog);
  return <ul className="reader__word-search-results">
    {hits.map((hit, index) => {
      const reference = parseReaderLocation(hit.reference)!;
      const path = previewReaderHref(hit.edition, passageRequest(reference));
      const label = displayPassage(reference, catalog);
      return <li key={hit.reference}>
        <h4>{path ? <Link to={path} preventScrollReset state={{ searchResultsReturn: returnTo }}>{label}</Link> : label}</h4>
        {renderVerse(index, <HighlightedVerse text={hit.text} matches={hit.matches} />)}
      </li>;
    })}
  </ul>;
}

export function ScriptureSearchResults({ search, hidden }: { search: { query: string; page: number }; hidden: boolean }) {
  const { query } = search;
  const location = useLocation();
  const [attempt, setAttempt] = useState(0);
  const [pageSelection, setPageSelection] = useState({ search, page: search.page });
  const [response, setResponse] = useState<{ query: string; attempt: number; catalog?: PassageCatalog; hits: ScriptureSearchHit[] | null }>();
  const region = useRef<HTMLElement>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let current = true;
    void Promise.all([getKjvSearchCorpus(), getPreviewEdition("kjv")]).then(([corpus, catalog]) => {
      if (current) setResponse({ query, attempt, catalog, hits: searchScriptureText(corpus, query) });
    }).catch(() => {
      if (current) setResponse({ query, attempt, hits: null });
    });
    return () => { current = false; };
  }, [query, attempt]);

  const hits = response?.query === query && response.attempt === attempt ? response.hits : undefined;
  const pageCount = Math.max(1, Math.ceil((hits?.length ?? 0) / pageSize));
  const requestedPage = pageSelection.search === search ? pageSelection.page : search.page;
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, pageCount) : 1;
  const start = (page - 1) * pageSize;
  const results = hits?.slice(start, start + pageSize);
  const returnParams = new URLSearchParams(withoutScriptureSearch(location.search));
  returnParams.set(scriptureQueryParam, query);
  if (page > 1) returnParams.set("page", String(page));
  const returnTo = location.pathname + "?" + returnParams;

  useEffect(() => {
    if (region.current) region.current.scrollTop = 0;
  }, [search]);

  function showPage(nextPage: number) {
    setPageSelection({ search, page: nextPage });
    if (region.current) region.current.scrollTop = 0;
    resultsHeading.current?.focus({ preventScroll: true });
  }

  return (
    <section className="reader__word-search" aria-label="KJV search results" ref={region} hidden={hidden}>
      {hits === undefined ? <p role="status">Searching the KJV…</p>
        : hits === null ? <div className="reader__word-search-status reader-dialog__actions">
          <p role="status">The KJV search data couldn’t be loaded.</p>
          <button type="button" onClick={() => setAttempt(value => value + 1)}>Retry</button>
        </div>
        : !hits.length ? <p role="status">No KJV verses found for “{query}”.</p>
        : <>
          <h3 tabIndex={-1} ref={resultsHeading} className="reader__word-search-count">
            {formatCount.format(hits.length)} {hits.length === 1 ? "verse" : "verses"} found
          </h3>
          {results && response?.catalog && <SearchHits key={returnTo} hits={results} catalog={response.catalog} returnTo={returnTo} />}
          {pageCount > 1 && <nav className="reader__chapter-nav reader__word-search-pages" aria-label="Search result pages">
            <button type="button" disabled={page === 1} onClick={() => showPage(page - 1)}>Previous</button>
            <span>Page {formatCount.format(page)} of {formatCount.format(pageCount)}</span>
            <button type="button" disabled={page === pageCount} onClick={() => showPage(page + 1)}>Next</button>
          </nav>}
        </>}
    </section>
  );
}
