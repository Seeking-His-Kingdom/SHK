import { useEffect, useId, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { ContextualLink, useContextualOrigin } from "../ContextualLink";
import { NavigationIcon } from "../NavigationIcon";
import { currentSiteMap } from "../site-map/current";
import { requireDestinationUrl } from "../site-map/projection";
import { getStrongsDictionary, type StrongsEntry, type StrongsLanguage } from "./preview";
import { ReaderModal } from "./ReaderDialog";
import { filterStrongsCatalog, strongsIdForLanguage } from "./strongs-catalog";
import { StrongsDefinition, StrongsTitle } from "./StrongsPreview";
import "./passage-picker.css";
import "./strongs-catalog.css";

type Dictionary = Awaited<ReturnType<typeof getStrongsDictionary>>;
type CatalogState = { status: "loading" | "error" } | { status: "ready"; dictionary: Dictionary };
const pageSize = 40;
const sourcesPath = requireDestinationUrl(currentSiteMap, "sources-and-attributions");
const concordanceSearchPath = requireDestinationUrl(currentSiteMap, "strongs-search");

export default function StrongsCatalog({ language }: { language: StrongsLanguage }) {
  const greek = language === "greek";
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const origin = useContextualOrigin();
  const headingId = useId();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<CatalogState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    void getStrongsDictionary(language).then(
      dictionary => { if (active) setState({ status: "ready", dictionary }); },
      () => { if (active) setState({ status: "error" }); },
    );
    return () => { active = false; };
  }, [language, attempt]);

  const query = params.get("q")?.trim() ?? "";
  const entryParam = params.get("entry");
  const requestedPage = Number(params.get("page"));
  const dictionary = state.status === "ready" ? state.dictionary : null;
  const entries = useMemo(() => dictionary ? Object.values(dictionary.entries)
    .filter((entry): entry is StrongsEntry => Boolean(entry?.lemma_unicode?.trim()))
    .sort((a, b) => a.id.localeCompare(b.id)) : [], [dictionary]);
  const matches = useMemo(() => filterStrongsCatalog(entries, query, language), [entries, query, language]);
  const last = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(requestedPage, last)) : 1;
  const id = entryParam && strongsIdForLanguage(entryParam, language);
  const entry = id ? dictionary?.entries[id] : undefined;
  const labels = id ? dictionary?.partsOfSpeech?.[id] : undefined;

  function searchFor(pageNumber: number, entryId?: string) {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    if (pageNumber > 1) next.set("page", String(pageNumber));
    if (entryId) next.set("entry", entryId);
    return { search: next.toString() };
  }

  function closeEntry() {
    if ((id && location.state?.strongsIndexEntry === id) || origin?.to.split(/[?#]/u, 1)[0] === concordanceSearchPath) {
      void navigate(-1);
    } else {
      void navigate(searchFor(page), { replace: true, preventScrollReset: true });
    }
  }

  if (state.status === "loading") return <p role="status">Loading the index…</p>;
  if (state.status === "error") return <div className="content-page__panel">
    <p>The index could not be loaded.</p>
    <button type="button" onClick={() => { setState({ status: "loading" }); setAttempt(value => value + 1); }}>Try again</button>
  </div>;

  return (
    <div className="content-page__panel strongs-catalog">
      <form className="strongs-catalog__filter" key={query} onSubmit={event => {
        event.preventDefault();
        const value = new FormData(event.currentTarget).get("q");
        const text = typeof value === "string" ? value.trim() : "";
        setParams(text ? { q: text } : {});
      }}>
        <label>Find an entry
          <input type="search" name="q" defaultValue={query} maxLength={100} autoComplete="off"
            placeholder={greek ? "e.g. G3056 or logos" : "e.g. H0430 or elohiym"} />
        </label>
        <button type="submit">Filter</button>
        {query && <Link to={{ search: "" }}>Clear</Link>}
      </form>
      {matches.length ? <>
        <p className="strongs-catalog__count" role="status">
          {(pageSize * (page - 1) + 1).toLocaleString("en-US")}–{Math.min(pageSize * page, matches.length).toLocaleString("en-US")}
          {" of "}{matches.length.toLocaleString("en-US")} entries
        </p>
        <ul className="strongs-catalog__list">
          {matches.slice(pageSize * (page - 1), pageSize * page).map(item => (
            <li key={item.id}>
              <Link to={searchFor(page, item.id)} preventScrollReset aria-haspopup="dialog" state={{ strongsIndexEntry: item.id }}>
                <strong>{item.id}</strong>
                <bdi lang={greek ? "grc" : "he"} dir={greek ? "ltr" : "rtl"}>{item.lemma_unicode}</bdi>
                {item.lemma_translit && <span>{item.lemma_translit}</span>}
              </Link>
            </li>
          ))}
        </ul>
        {last > 1 && (
          <nav className="strongs-catalog__pages" aria-label="Index pages">
            {page > 1 && <Link to={searchFor(page - 1)}>Previous</Link>}
            <span>Page {page} of {last}</span>
            {page < last && <Link to={searchFor(page + 1)}>Next</Link>}
          </nav>
        )}
      </> : <p role="status">No entries match that filter.</p>}
      <p className="strongs-catalog__credits">
        <ContextualLink to={sourcesPath + "#strongs-" + language}>Dictionary source and license</ContextualLink>
      </p>
      {entryParam !== null && (
        <ReaderModal key={entryParam} className="passage-picker strongs-catalog__dialog" titleId={headingId} onClose={closeEntry}>
          <header>
            <h2 id={headingId}>{entry?.lemma_unicode ? <StrongsTitle entry={entry} /> : "Entry unavailable"}</h2>
            <button type="button" className="strongs-catalog__close" aria-label="Close entry" onClick={closeEntry}>
              <NavigationIcon name="close" />
            </button>
          </header>
          <div className="passage-picker__body">
            {entry?.lemma_unicode ? <>
              <StrongsDefinition entry={{ ...entry, partsOfSpeech: labels }} heading={false} labelDefinition inlineOccurrences />
              <p className="strongs-catalog__credits">
                <ContextualLink to={sourcesPath + "#strongs-" + language}>Dictionary source and license</ContextualLink>
              </p>
            </> : <p>No dictionary entry is available for that number in this index.</p>}
          </div>
        </ReaderModal>
      )}
    </div>
  );
}
