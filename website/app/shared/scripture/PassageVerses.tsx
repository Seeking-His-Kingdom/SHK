import { Fragment, useEffect, useState } from "react";
import { bibleBookSections } from "./book-catalog";
import { GreekStrongsDefinition } from "./GreekStrongsPreview";
import type { LocatedVerse, ScriptureResult, ScriptureVerse, StrongsChapter, StrongsSpan } from "./lookup";
import { getGreekStrongsEntry } from "./preview";
import type { GreekStrongsEntry } from "./preview";
import type { PassageReference } from "./preview-references";
import { sourceNoteParts } from "./source-notes";

export type PassageVerse = Pick<LocatedVerse, "book" | "chapter" | "verse">;

const newTestamentBooks = new Set<string>(bibleBookSections
  .filter(section => section.testament === "new")
  .flatMap(section => section.books.map(book => book.id)));

function verseText({ text, styles = [] }: ScriptureVerse, from = 0, to = text.length) {
  if (from === to) return null;
  const italic = styles.filter(span => (span.marker === "add" || span.marker === "it") && span.start < to && span.end > from);
  if (italic.length === 0) return text.slice(from, to);
  const edges = italic.flatMap(({ start, end }) => [Math.max(from, start), Math.min(to, end)]);
  const positions = [...new Set([from, to, ...edges])].sort((a, b) => a - b);
  return positions.slice(0, -1).map((start, index) => {
    const end = positions[index + 1] ?? to;
    const value = text.slice(start, end);
    return italic.some(span => span.start <= start && span.end >= end)
      ? <em key={start}>{value}</em>
      : value;
  });
}

type SelectedWord = { verseKey: string; span: StrongsSpan; text: string };
type WordDefinitions = { word: SelectedWord; entries: (GreekStrongsEntry | null)[] | null };

function LinkedWordDefinitions({ word }: { word: SelectedWord }) {
  const [result, setResult] = useState<WordDefinitions | null>(null);

  useEffect(() => {
    let current = true;
    void Promise.all(word.span.ids.map(getGreekStrongsEntry)).then(
      entries => { if (current) setResult({ word, entries }); },
      () => { if (current) setResult({ word, entries: null }); },
    );
    return () => { current = false; };
  }, [word]);

  const entries = result?.word === word ? result.entries : undefined;
  return (
    <div className="passage-picker__word-definitions">
      <p><strong>{word.text}</strong></p>
      {entries === undefined && <p>Loading Greek definition…</p>}
      {entries === null && <p>The definition could not be loaded.</p>}
      {entries?.map((entry, index) => entry
        ? <GreekStrongsDefinition key={entry.id} entry={entry} heading="h4" />
        : <p key={word.span.ids[index]}>{word.span.ids[index]} is unavailable in the Greek dictionary.</p>)}
    </div>
  );
}

type PassageVersesProps = {
  verses: readonly PassageVerse[];
  bookNames: ReadonlyMap<string, string>;
  language?: string;
  direction: "ltr" | "rtl";
  loadGreekWordLinks?: (reference: string) => Promise<ScriptureResult<StrongsChapter>>;
  followCrossReference: (selection: PassageReference, label: string) => void;
};

type LinkedChapters = { status: "ready"; chapters: ReadonlyMap<string, StrongsChapter> } | { status: "error" };

export function PassageVerses({ verses, bookNames, language, direction, loadGreekWordLinks, followCrossReference }: PassageVersesProps) {
  const [showLinks, setShowLinks] = useState(false);
  const [links, setLinks] = useState<LinkedChapters | null>(null);
  const [selectedWord, setSelectedWord] = useState<SelectedWord | null>(null);
  const supportsGreek = loadGreekWordLinks && newTestamentBooks.has(verses[0]?.book ?? "");

  useEffect(() => {
    if (!showLinks || !supportsGreek || !loadGreekWordLinks) return;
    let current = true;
    const addresses = new Set(verses.map(({ book, chapter }) => book + "." + chapter));
    void Promise.all([...addresses].map(async address => {
      const result = await loadGreekWordLinks(address);
      if (!result.ok) throw new Error("Greek word links are unavailable");
      return [address, result.value] as const;
    })).then(
      chapters => { if (current) setLinks({ status: "ready", chapters: new Map(chapters) }); },
      () => { if (current) setLinks({ status: "error" }); },
    );
    return () => { current = false; };
  }, [loadGreekWordLinks, showLinks, supportsGreek, verses]);

  return (
    <>
      {supportsGreek && (
        <label className="passage-picker__word-toggle">
          <input type="checkbox" checked={showLinks} onChange={event => {
            setShowLinks(event.currentTarget.checked);
            setSelectedWord(null);
            setLinks(null);
          }} />
          Show Greek word links
        </label>
      )}
      {showLinks && !links && <p>Loading Greek word links…</p>}
      {showLinks && links?.status === "error" && <p>Greek word links could not be loaded. Turn them on again to retry.</p>}
      {verses.map(({ book, chapter, verse: row }) => {
        const address = book + "." + chapter;
        const key = address + "." + row.label;
        const spans = supportsGreek && showLinks && links?.status === "ready" ? links.chapters.get(address)?.verses[row.label] ?? [] : [];
        const selected = supportsGreek && showLinks && selectedWord?.verseKey === key ? selectedWord : null;
        return (
          <div key={key} className="passage-picker__verse">
            {row.text ? (
              <p lang={language} dir={direction}>
                <bdi>{row.label}</bdi>{" "}
                {spans.map((span, index) => (
                  <Fragment key={span.start}>
                    {verseText(row, spans[index - 1]?.end ?? 0, span.start)}
                    <button type="button" className="passage-picker__linked-word" aria-expanded={selected?.span.start === span.start}
                      onClick={() => setSelectedWord(selected?.span.start === span.start
                        ? null : { verseKey: key, span, text: row.text.slice(span.start, span.end) })}>
                      {verseText(row, span.start, span.end)}
                    </button>
                  </Fragment>
                ))}
                {verseText(row, spans.at(-1)?.end ?? 0)}
              </p>
            ) : <p>Verses {row.label} contain a source note only.</p>}
            {selected && <LinkedWordDefinitions word={selected} />}
            {!!row.notes?.length && (
              <details open={!row.text}>
                <summary>{row.notes.length === 1 ? "Source note" : "Source notes"}</summary>
                {row.notes.map((note, index) => (
                  <p key={index}>{sourceNoteParts(note.usfm, bookNames).map(({ text, target }, position) => target ? (
                    <button key={position} type="button" className="passage-picker__cross-reference"
                      onClick={() => followCrossReference(target, text.trim())}>{text}</button>
                  ) : text)}</p>
                ))}
              </details>
            )}
          </div>
        );
      })}
    </>
  );
}
