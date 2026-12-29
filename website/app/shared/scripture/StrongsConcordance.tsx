import { useId, useState } from "react";
import { bibleBookSections } from "./book-catalog";
import { getStrongsConcordance } from "./preview";
import type { StrongsConcordanceEntry, StrongsLanguage } from "./preview";
import type { PassageReference } from "./preview-references";
import { StrongsOccurrencePreview } from "./StrongsOccurrencePreview";

type Result = { status: "loading" | "error" } | { status: "ready"; entry: StrongsConcordanceEntry | null };
const books = new Map<string, string>(bibleBookSections.flatMap(section => section.books.map(({ id, name }) => [id, name] as const)));
const pageSize = 20;

export function StrongsConcordance({ language, id, openVerse, inlineOccurrences }: {
  language: StrongsLanguage;
  id: string;
  openVerse?: (selection: PassageReference, label: string) => void;
  inlineOccurrences?: boolean;
}) {
  const [result, setResult] = useState<Result | null>(null);
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  const previewId = useId();
  const testament = language === "greek" ? "New Testament" : "Old Testament";

  function load() {
    setResult({ status: "loading" });
    void getStrongsConcordance(language, id).then(
      entry => setResult({ status: "ready", entry }),
      () => setResult({ status: "error" }),
    );
  }

  const entry = result?.status === "ready" ? result.entry : null;
  const start = pageSize * page;
  const end = Math.min(start + pageSize, entry?.verses.length ?? 0);

  function changePage(next: number) {
    setExpanded(null);
    setPage(next);
  }

  return (
    <details className="passage-picker__occurrences" onToggle={event => {
      if (event.currentTarget.open && !result) load();
    }}>
      <summary>KJV {testament} occurrences</summary>
      {result?.status === "loading" && <p role="status">Loading verse references…</p>}
      {result?.status === "error" && <p>Verse references could not be loaded. <button type="button" onClick={load}>Retry</button></p>}
      {result?.status === "ready" && !entry && <p>No linked verses in the KJV {testament}.</p>}
      {entry && (
        <>
          <p>{entry.occurrences.toLocaleString("en-US")} {entry.occurrences === 1 ? "occurrence" : "occurrences"} in {entry.verses.length.toLocaleString("en-US")} {entry.verses.length === 1 ? "verse" : "verses"}</p>
          <ul className="passage-picker__occurrence-list">
            {entry.verses.slice(start, end).map(([book, chapter, verse, count]) => {
              const label = (books.get(book) ?? book) + " " + chapter + ":" + verse;
              const selection = { book, chapter: String(chapter), verse };
              const key = book + "." + chapter + "." + verse;
              const isExpanded = key === expanded;
              return <li key={key}>
                {inlineOccurrences ? <button type="button" className="passage-picker__cross-reference"
                  aria-expanded={isExpanded} aria-controls={isExpanded ? previewId : undefined}
                  onClick={() => setExpanded(isExpanded ? null : key)}>{label}</button>
                  : openVerse ? <button type="button" className="passage-picker__cross-reference"
                    onClick={() => openVerse(selection, label)}>{label}</button>
                    : label}
                {count > 1 && <span> · {count} occurrences</span>}
                {inlineOccurrences && isExpanded && <StrongsOccurrencePreview id={previewId} reference={label} />}
              </li>;
            })}
          </ul>
          {entry.verses.length > pageSize && (
            <div className="passage-picker__occurrence-pagination">
              <button type="button" disabled={page === 0} onClick={() => changePage(page - 1)}>Previous</button>
              <span role="status">{start + 1}–{end} of {entry.verses.length.toLocaleString("en-US")}</span>
              <button type="button" disabled={end === entry.verses.length} onClick={() => changePage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </details>
  );
}
