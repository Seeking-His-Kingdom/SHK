import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { ContextualLink } from "../ContextualLink";
import { NavigationIcon } from "../NavigationIcon";
import { currentSiteMap } from "../site-map/current";
import { requireDestinationUrl } from "../site-map/projection";
import { getScsData } from "./preview";
import type { StrongsLanguage } from "./preview";
import { makeScsTerms, scsAlphabets, scsBookNames, scsBooks, scsCsv, scsExample, scsLanguages, searchScs } from "./scs-search";
import type { ScsMatch, ScsTerm } from "./scs-search";
import { StrongsOccurrencePreview } from "./StrongsOccurrencePreview";
import "./strongs-catalog.css";
import "./scs-tool.css";

const pageSize = 12;
const format = (number: number) => number.toLocaleString("en-US");
const numberAndLabel = (amount: number, label: string) => `${format(amount)} ${label}${amount === 1 ? "" : "s"}`;
const languages = { greek: "Greek", hebrew: "Hebrew" } as const;
const sourcesPath = requireDestinationUrl(currentSiteMap, "sources-and-attributions");
const indexPaths = {
  greek: requireDestinationUrl(currentSiteMap, "strongs-greek"),
  hebrew: requireDestinationUrl(currentSiteMap, "strongs-hebrew"),
};
type SearchState = { status: "loading" | "error" } | { status: "ready"; terms: ScsTerm[] };
type SetFilter = (key: string, value: string | readonly string[]) => void;
const advancedFilterKeys = [
  "pos", "testament", "min", "max", "book", "book-from", "book-to",
  ...scsLanguages.flatMap(language => [
    language + "-letter", language + "-letter-from", language + "-letter-to",
  ]),
];

export default function ScsTool() {
  const [state, setState] = useState<SearchState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void getScsData().then(
      groups => { if (active) setState({ status: "ready", terms: groups.flatMap(group => makeScsTerms(group.language, group.entries, group.usage)) }); },
      () => { if (active) setState({ status: "error" }); },
    );
    return () => { active = false; };
  }, [attempt]);

  if (state.status === "ready") return <ScsResults terms={state.terms} />;
  return <div className="content-page__panel scs__message">
    {state.status === "loading" ? <p role="status">Loading the concordance…</p> : <>
      <p role="alert">The concordance could not be loaded.</p>
      <button type="button" onClick={() => { setState({ status: "loading" }); setAttempt(value => value + 1); }}>Try again</button>
    </>}
  </div>;
}

function ScsResults({ terms }: { terms: ScsTerm[] }) {
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const searchId = useId();
  const filterId = useId();
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const matches = useMemo(() => searchScs(terms, params), [terms, params]);
  const categories = useMemo(() => [...new Set(terms.flatMap(term => term.categories))].sort(), [terms]);
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const requestedPage = Number(params.get("page"));
  const page = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(pages, requestedPage)) : 1;
  const query = params.get("q") ?? "";
  const language = params.get("language") ?? "";
  const chosenCategories = params.getAll("pos");
  const selectedPartsOfSpeech = chosenCategories.length ? categories.filter(category => chosenCategories.includes(category)) : categories;
  const filterChips = activeFilterChips(params, categories, selectedPartsOfSpeech);

  function updateFilters(update: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(params);
    update(next);
    next.delete("page");
    setParams(next, { replace: true, preventScrollReset: true });
  }

  function setFilter(key: string, value: string | readonly string[]) {
    updateFilters(next => {
      next.delete(key);
      const values = typeof value === "string" ? (value ? [value] : []) : value;
      for (const item of values) next.append(key, item);
    });
  }

  function setPartsOfSpeech(selection: readonly string[]) {
    setFilter("pos", selection.length === categories.length ? [] : selection.length ? selection : [""]);
  }

  function clearFilters(keys: readonly string[]) {
    updateFilters(next => { for (const key of keys) next.delete(key); });
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("q");
    if (typeof value === "string") setFilter("q", value.trim());
  }

  function go(nextPage: number) {
    const next = new URLSearchParams(params);
    if (nextPage > 1) next.set("page", String(nextPage));
    else next.delete("page");
    setParams(next, { preventScrollReset: true });
    resultsHeading.current?.focus();
  }

  function exportResults() {
    const url = URL.createObjectURL(new Blob(["\uFEFF", scsCsv(matches)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "strongs-search.csv";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className="scs">
    <div className="content-page__panel scs__controls">
      <form className="scs__search" role="search" aria-label="Strong’s Concordance Search" onSubmit={search}>
        <label htmlFor={searchId}>Search by Strong’s number, word, or meaning</label>
        <div className="scs__search-field">
          <input key={query} id={searchId} name="q" type="search" defaultValue={query} maxLength={160}
            placeholder="e.g. G3056, logos, or word" autoComplete="off" />
          <button type="submit" className="scs__submit"><NavigationIcon name="search" />Search</button>
        </div>
      </form>
      <div className="scs__tools">
        <div className="scs__languages" role="group" aria-label="Language">
          <button type="button" aria-pressed={!language} onClick={() => setFilter("language", "")}>All</button>
          {scsLanguages.map(name => <button type="button" key={name} aria-pressed={language === name}
            onClick={() => setFilter("language", name)}>{languages[name]}</button>)}
        </div>
        <button type="button" className="scs__filter-toggle" aria-expanded={showFilters} aria-controls={filterId}
          onClick={() => setShowFilters(open => !open)}>
          <NavigationIcon name="settings" />{filterChips.length ? "Filters active" : "Filters"}
        </button>
        {filterChips.length > 0 && <button type="button" className="scs__reset"
          onClick={() => clearFilters(advancedFilterKeys)}>Reset filters</button>}
      </div>
      {filterChips.length > 0 && <div className="scs__filter-chips" role="group" aria-label="Active filters">
        {filterChips.map(({ label, keys }) => <button type="button" key={keys[0]}
          aria-label={"Clear filter: " + label} onClick={() => clearFilters(keys)}>
          {label}<NavigationIcon name="close" />
        </button>)}
      </div>}
      <div id={filterId} hidden={!showFilters}>
        <ScsFilters params={params} setFilter={setFilter} categories={categories}
          selectedPartsOfSpeech={selectedPartsOfSpeech} setPartsOfSpeech={setPartsOfSpeech} />
      </div>
    </div>

    <div className="scs__results">
      <div className="scs__results-bar">
        <div>
          <h2 ref={resultsHeading} tabIndex={-1}>Results</h2>
          <p role="status">{matches.length
            ? `${format((page - 1) * pageSize + 1)}–${format(Math.min(page * pageSize, matches.length))} of ${format(matches.length)} ${matches.length === 1 ? "match" : "matches"}`
            : "No matching entries"}</p>
        </div>
        <div className="scs__result-actions">
          <label>Sort by
            <select value={params.get("sort") || ""} onChange={event => setFilter("sort", event.currentTarget.value)}>
              <option value="">Strong’s number</option>
              <option value="frequency">Tagged occurrences</option>
              <option value="books">Distinct books</option>
            </select>
          </label>
          <button type="button" onClick={exportResults} disabled={!matches.length}
            aria-label="Export all matching entries as CSV">Export CSV</button>
        </div>
      </div>
      {matches.length > 0 ? <ul className="scs__result-list">
        {matches.slice((page - 1) * pageSize, page * pageSize).map(match => <ScsResult key={match.term.id} match={match} />)}
      </ul> : <p className="content-page__panel scs__message">Try another search or change your filters.</p>}
      {pages > 1 && <nav className="scs__pagination" aria-label="Result pages">
        <button type="button" onClick={() => go(page - 1)} disabled={page === 1}>Previous</button>
        <span>Page {format(page)} of {format(pages)}</span>
        <button type="button" onClick={() => go(page + 1)} disabled={page === pages}>Next</button>
      </nav>}
      <p className="scs__credits"><ContextualLink to={sourcesPath + "#bible-study-sources"}>Sources and Attributions</ContextualLink></p>
    </div>
  </div>;
}

function toggle(values: string[], value: string) {
  return values.includes(value) ? values.filter(item => item !== value) : [...values, value];
}

function summarizeChoices(values: readonly string[], pluralLabel: string) {
  return values.length > 3 ? `${format(values.length)} ${pluralLabel}` : values.join(", ");
}

function activeFilterChips(params: URLSearchParams, categories: string[], selectedPartsOfSpeech: string[]) {
  const chips: { label: string; keys: string[] }[] = [];
  const language = params.get("language");
  const testament = params.get("testament");
  if (testament === "old" || testament === "new") {
    chips.push({ label: testament === "old" ? "Old Testament" : "New Testament", keys: ["testament"] });
  }
  if (params.has("pos")) {
    const excluded = categories.filter(category => !selectedPartsOfSpeech.includes(category));
    const detail = excluded.length && excluded.length < selectedPartsOfSpeech.length
      ? "except " + summarizeChoices(excluded, "categories")
      : summarizeChoices(selectedPartsOfSpeech, "categories") || "none selected";
    chips.push({ label: "Part of speech: " + detail, keys: ["pos"] });
  }
  const min = params.get("min");
  const max = params.get("max");
  if (min || max) {
    const range = min && max ? `${min}–${max}` : min ? `≥ ${min}` : `≤ ${max}`;
    chips.push({ label: "Occurrences: " + range, keys: ["min", "max"] });
  }
  const from = scsBookNames.get(params.get("book-from") ?? "");
  const to = scsBookNames.get(params.get("book-to") ?? "");
  if (from || to) {
    const range = from && to && from !== to ? from + "–" + to : from ?? to;
    chips.push({ label: "Book range: " + range, keys: ["book-from", "book-to"] });
  }
  const books = params.getAll("book").flatMap(id => scsBookNames.get(id) ?? []);
  if (books.length) chips.push({ label: "Books: " + summarizeChoices(books, "books"), keys: ["book"] });
  for (const name of scsLanguages) {
    if (language && language !== name) continue;
    const key = name + "-letter";
    const from = params.get(key + "-from") ?? "";
    const to = params.get(key + "-to") ?? "";
    const letters = params.getAll(key);
    if (from && to && from !== to) letters.push(from + "–" + to);
    else if (from || to) letters.push(from || to);
    if (letters.length) chips.push({
      label: languages[name] + " initials: " + summarizeChoices(letters, "selections"),
      keys: [key, key + "-from", key + "-to"],
    });
  }
  return chips;
}

function ScsFilters({ params, setFilter, categories, selectedPartsOfSpeech, setPartsOfSpeech }: {
  params: URLSearchParams;
  setFilter: SetFilter;
  categories: string[];
  selectedPartsOfSpeech: string[];
  setPartsOfSpeech: (selection: readonly string[]) => void;
}) {
  const selectedBooks = params.getAll("book");
  const language = params.get("language");
  return <div className="scs__advanced">
    <div className="scs__advanced-grid">
      <label>Testament
        <select value={params.get("testament") ?? ""} onChange={event => setFilter("testament", event.currentTarget.value)}>
          <option value="">Both testaments</option>
          <option value="old">Old Testament</option>
          <option value="new">New Testament</option>
        </select>
      </label>
      <fieldset>
        <legend>KJV tagged occurrences</legend>
        <div className="scs__range">
          <label>Minimum<input type="number" min="0" step="1" value={params.get("min") ?? ""}
            onChange={event => setFilter("min", event.currentTarget.value)} /></label>
          <label>Maximum<input type="number" min="0" step="1" value={params.get("max") ?? ""}
            onChange={event => setFilter("max", event.currentTarget.value)} /></label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Book range</legend>
        <div className="scs__range">
          {(["from", "to"] as const).map(end => <label key={end}>{end === "from" ? "From book" : "To book"}
            <select value={params.get("book-" + end) ?? ""} onChange={event => setFilter("book-" + end, event.currentTarget.value)}>
              <option value="">Choose book</option>
              {scsBooks.map(book => <option key={book.id} value={book.id}>{book.name}</option>)}
            </select>
          </label>)}
        </div>
      </fieldset>
    </div>
    <details className="scs__part-options">
      <summary>Part of speech{params.has("pos") ? ` (${selectedPartsOfSpeech.length} selected)` : ""}</summary>
      <div className="scs__part-list" role="group" aria-label="Parts of speech">
        <div className="scs__selection-actions">
          <button type="button" disabled={selectedPartsOfSpeech.length === categories.length}
            onClick={() => setPartsOfSpeech(categories)}>Select all</button>
          <button type="button" disabled={!selectedPartsOfSpeech.length}
            onClick={() => setPartsOfSpeech([])}>Deselect all</button>
        </div>
        {categories.map(category => <label key={category}>
          <input type="checkbox" checked={selectedPartsOfSpeech.includes(category)}
            onChange={() => setPartsOfSpeech(toggle(selectedPartsOfSpeech, category))} />
          {category}
        </label>)}
      </div>
    </details>
    <details className="scs__book-options">
      <summary>Choose individual books{selectedBooks.length ? ` (${selectedBooks.length})` : ""}</summary>
      <div className="scs__book-list">
        {scsBooks.map(book => <label key={book.id}>
          <input type="checkbox" checked={selectedBooks.includes(book.id)} onChange={() => setFilter("book", toggle(selectedBooks, book.id))} />
          {book.name}
        </label>)}
      </div>
    </details>
    {scsLanguages.filter(name => !language || language === name).map(name => <LetterFilter
      key={name} language={name} params={params} setFilter={setFilter} />)}
  </div>;
}

function LetterFilter({ language, params, setFilter }: { language: StrongsLanguage; params: URLSearchParams; setFilter: SetFilter }) {
  const key = language + "-letter";
  const selected = params.getAll(key);
  return <details className="scs__letter-filter">
    <summary>{languages[language]} initial letters{selected.length ? ` (${selected.length})` : ""}</summary>
    <div className="scs__letters" role="group" aria-label={languages[language] + " letters"}>
      {scsAlphabets[language].map(letter => <button type="button" key={letter} aria-pressed={selected.includes(letter)}
        lang={language === "greek" ? "grc" : "he"} onClick={() => setFilter(key, toggle(selected, letter))}>{letter}</button>)}
    </div>
    <div className="scs__range">
      {(["from", "to"] as const).map(end => <label key={end}>{(end === "from" ? "From " : "To ") + languages[language] + " letter"}
        <select value={params.get(key + "-" + end) ?? ""} onChange={event => setFilter(key + "-" + end, event.currentTarget.value)}>
          <option value="">Choose letter</option>
          {scsAlphabets[language].map(letter => <option key={letter}>{letter}</option>)}
        </select>
      </label>)}
    </div>
  </details>;
}

function ScsResult({ match: { term, books, tagged, verses } }: { match: ScsMatch }) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const reference = books[0] ? scsExample(books[0]) : null;
  const renderings = term.kjv_def?.replace(/^:\s*-+/u, "").trim();
  return <li className="scs-result">
    <article>
      <header className="scs-result__head">
        <h3>
          <ContextualLink to={indexPaths[term.language] + "?entry=" + term.id}>
            <span className="scs-result__number">{term.id}</span>
            <bdi lang={term.language === "greek" ? "grc" : "he"}>{term.lemma_unicode}</bdi>
          </ContextualLink>
        </h3>
        <p className="scs-result__metadata">
          {term.lemma_translit && <>{term.lemma_translit} <span aria-hidden="true">·</span> </>}
          {languages[term.language]}
        </p>
      </header>
      <dl className="scs-result__fields">
        {!!term.partsOfSpeech?.length && <div>
          <dt>{term.partsOfSpeech.length === 1 ? "Part of speech" : "Parts of speech"}</dt>
          <dd>{term.partsOfSpeech.join(", ")}</dd>
        </div>}
        {term.definition && <div><dt>Definition</dt><dd>{term.definition}</dd></div>}
        {renderings && <div><dt>KJV renderings</dt><dd>{renderings}</dd></div>}
      </dl>
      <div className="scs-result__usage">
        <span><strong>{format(tagged)}</strong> KJV tagged {tagged === 1 ? "occurrence" : "occurrences"}</span>
        <span>{numberAndLabel(verses, "linked verse")}</span>
        {books.length > 0 && <details>
          <summary>{numberAndLabel(books.length, "book")}</summary>
          <ul aria-label="KJV tagged occurrences by book">
            {books.map(([book, count]) => <li key={book}>{scsBookNames.get(book) ?? book} <strong>{format(count)}</strong></li>)}
          </ul>
        </details>}
      </div>
      {reference && <div className="scs-result__example">
        <button type="button" className="scs-result__reference" aria-expanded={expanded} aria-controls={expanded ? id : undefined}
          onClick={() => setExpanded(value => !value)} aria-label={"Preview " + reference + " (KJV)"}>
          <NavigationIcon name="bible" />{reference}
        </button>
        {expanded && <StrongsOccurrencePreview key={reference} id={id} reference={reference} />}
      </div>}
    </article>
  </li>;
}
