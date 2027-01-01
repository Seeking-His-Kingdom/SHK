import { Fragment, useEffect, useId, useState, type MouseEvent, type ReactNode } from "react";
import { NavigationIcon } from "../NavigationIcon";
import { bibleBookSections } from "./book-catalog";
import { LinkedStrongsDefinitions } from "./StrongsPreview";
import type { LocatedVerse, ScriptureResult, ScriptureVerse, StrongsChapter, StrongsSpan } from "./lookup";
import type { StrongsLanguage } from "./preview";
import type { PassageReference } from "./preview-references";
import { sourceNoteParts } from "./source-notes";
import "./passage-verses.css";

export type PassageVerse = Pick<LocatedVerse, "book" | "chapter" | "verse"> & { redLetterExcerpts?: readonly string[] };

function selectVerseText(event: MouseEvent<HTMLElement>, address: string, toggle: (address: string) => void) {
  if (event.target instanceof Element && event.target.closest("button, a")) return;
  const selection = window.getSelection();
  if (selection && !selection.isCollapsed && selection.containsNode(event.currentTarget, true)) return;
  toggle(address);
}

const wordLinkLanguages = new Map<string, StrongsLanguage>(bibleBookSections.flatMap(({ testament, books }) =>
  books.map(({ id }) => [id, testament === "new" ? "greek" : "hebrew"] as const)));

function verseText({ text, styles = [] }: ScriptureVerse, redLetter: boolean, from = 0, to = text.length) {
  if (from === to) return null;
  const formatting = styles.filter(({ marker, start, end }) =>
    start < end && start < to && end > from && (marker === "add" || marker === "it" || (redLetter && marker === "wj")));
  if (formatting.length === 0) return text.slice(from, to);
  const edges = formatting.flatMap(({ start, end }) => [Math.max(from, start), Math.min(to, end)]);
  const positions = [...new Set([from, to, ...edges])].sort((a, b) => a - b);
  return positions.slice(0, -1).map((start, index) => {
    const end = positions[index + 1] ?? to;
    const markers = formatting.filter(span => span.start <= start && span.end >= end).map(span => span.marker);
    const value = text.slice(start, end);
    const italic = markers.includes("add") || markers.includes("it");
    if (markers.includes("wj")) {
      return <span key={start} className="passage-picker__red-letter">{italic ? <em>{value}</em> : value}</span>;
    }
    return italic ? <em key={start}>{value}</em> : value;
  });
}

type SelectedWord = { verseKey: string; span: StrongsSpan; text: string };

type PassageVersesProps = {
  verses: readonly PassageVerse[];
  bookNames: ReadonlyMap<string, string>;
  language?: string;
  direction: "ltr" | "rtl";
  redLetter?: boolean;
  chapterHeadings?: boolean;
  notesInMargin?: boolean;
  hideVerseNumber?: boolean;
  loadWordLinks?: (language: StrongsLanguage, reference: string) => Promise<ScriptureResult<StrongsChapter>>;
  wordStudy?: boolean;
  followCrossReference: (selection: PassageReference, label: string) => void;
  openKjvVerse?: (selection: PassageReference, label: string) => void;
  connectionLink?: (address: string, covered: readonly string[]) => ReactNode;
  selectedLabels?: ReadonlySet<string>;
  onToggleSelection?: (address: string) => void;
  selectionActions?: { address: string; content: ReactNode };
};

type LinkedChapters = { status: "ready"; chapters: ReadonlyMap<string, StrongsChapter> } | { status: "error" };

export function PassageVerses({ verses, bookNames, language, direction, redLetter = false, chapterHeadings, notesInMargin = false,
  hideVerseNumber = false, loadWordLinks, wordStudy = false, followCrossReference, openKjvVerse, connectionLink, selectedLabels,
  onToggleSelection, selectionActions }: PassageVersesProps) {
  const [linksEnabled, setLinksEnabled] = useState(false);
  const [links, setLinks] = useState<LinkedChapters | null>(null);
  const [linksAttempt, setLinksAttempt] = useState(0);
  const [selectedWord, setSelectedWord] = useState<SelectedWord | null>(null);
  const [expandedNotes, setExpandedNotes] = useState<ReadonlySet<string>>(() => new Set());
  const notesId = useId();
  const definitionId = useId();
  const showLinks = wordStudy || linksEnabled;
  const wordLinkLanguage = loadWordLinks && (openKjvVerse || wordStudy) ? wordLinkLanguages.get(verses[0]?.book ?? "") : undefined;
  const wordLinkLabel = wordLinkLanguage === "hebrew" ? "Hebrew" : "Greek";

  function toggleNotes(key: string) {
    setExpandedNotes(current => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  useEffect(() => {
    if (!showLinks || !wordLinkLanguage || !loadWordLinks) return;
    let current = true;
    const addresses = new Set(verses.map(({ book, chapter }) => book + "." + chapter));
    void Promise.all([...addresses].map(async address => {
      const result = await loadWordLinks(wordLinkLanguage, address);
      if (wordStudy && !result.ok && result.status === "annotations-unavailable") return null;
      if (!result.ok) throw new Error("Strong’s word links are unavailable");
      return [address, result.value] as const;
    })).then(
      chapters => { if (current) setLinks({ status: "ready", chapters: new Map(chapters.filter(chapter => chapter !== null)) }); },
      () => { if (current) setLinks({ status: "error" }); },
    );
    return () => { current = false; };
  }, [loadWordLinks, showLinks, wordLinkLanguage, verses, wordStudy, linksAttempt]);

  const hasWordLinks = links?.status === "ready" && verses.some(({ book, chapter, verse }) =>
    !!links.chapters.get(`${book}.${chapter}`)?.verses[verse.label]?.length);

  return (
    <>
      {wordLinkLanguage && !wordStudy && (
        <label className="passage-picker__word-toggle">
          <input type="checkbox" checked={showLinks} onChange={event => {
            setLinksEnabled(event.currentTarget.checked);
            setSelectedWord(null);
            setLinks(null);
          }} />
          Show {wordLinkLabel} word links
        </label>
      )}
      {showLinks && wordLinkLanguage && !links && <p role="status">Loading {wordLinkLabel} word links…</p>}
      {showLinks && links?.status === "error" && <p role="status">{wordLinkLabel} word links could not be loaded.{" "}
        {wordStudy ? <button type="button" onClick={() => {
          setLinks(null);
          setLinksAttempt(value => value + 1);
        }}>Retry</button> : "Turn them on again to retry."}
      </p>}
      {wordStudy && (!wordLinkLanguage || links?.status === "ready") && <p className="passage-picker__hint" role="status">
        {hasWordLinks ? "Select an underlined word or phrase." : "No verified word links are available for this verse."}
      </p>}
      {verses.map(({ book, chapter, verse: row, redLetterExcerpts }, index) => {
        const address = book + "." + chapter;
        const key = address + "." + row.label;
        const spans = wordLinkLanguage && showLinks && links?.status === "ready" ? links.chapters.get(address)?.verses[row.label] ?? [] : [];
        const selected = wordLinkLanguage && showLinks && selectedWord?.verseKey === key ? selectedWord : null;
        const inSelection = selectedLabels?.has(key) || undefined;
        const notes = redLetterExcerpts ? [] : row.notes ?? [];
        const showNotes = !row.text || expandedNotes.has(key);
        const noteLabel = notes.length === 1 ? "Source note" : "Source notes";
        const notePanelId = `${notesId}-${key}`;
        const noteButton = notes.length > 0 && (
          <button type="button" className="passage-picker__note-toggle" lang="en"
            title={noteLabel} aria-label={`${noteLabel} for verse ${row.label}`}
            aria-expanded={showNotes} aria-controls={notePanelId} onClick={() => toggleNotes(key)}>
            <NavigationIcon name="page" />
          </button>
        );
        const verseNumber = hideVerseNumber ? null : onToggleSelection ? (
          <button type="button" className="reader__verse-number" aria-label={`Verse ${row.label}`}
            aria-pressed={!!inSelection} onClick={() => onToggleSelection(key)}>
            <bdi>{row.label}</bdi>
          </button>
        ) : <bdi>{row.label}</bdi>;
        const connections = row.text ? connectionLink?.(key, row.covers) : null;
        const previous = verses[index - 1];
        return <Fragment key={key}>
          {chapterHeadings && (previous?.book !== book || previous.chapter !== chapter) &&
            <h3 className="reader__verse-chapter">{bookNames.get(book) ?? book} {chapter}</h3>}
          <div className="passage-picker__verse" data-verse-address={key} data-selected={inSelection}
            tabIndex={onToggleSelection || inSelection ? -1 : undefined}>
            {row.text ? (
              <p lang={language} dir={direction}>
                {onToggleSelection || (notesInMargin && noteButton) || connections ? (
                  <span className="reader__verse-gutter">
                    {verseNumber}
                    {notesInMargin && noteButton}
                    {connections}
                  </span>
                ) : verseNumber}{" "}
                <span className={onToggleSelection ? "reader__verse-text" : undefined}
                  onClick={onToggleSelection ? event => selectVerseText(event, key, onToggleSelection) : undefined}>
                  {redLetterExcerpts ? redLetterExcerpts.map((excerpt, part) => <Fragment key={part}>
                    {part > 0 && <br />}
                    <span className="passage-picker__red-letter reader__verse-excerpt">{excerpt}</span>
                  </Fragment>) : <>
                    {spans.map((span, index) => (
                      <Fragment key={span.start}>
                        {verseText(row, redLetter, spans[index - 1]?.end ?? 0, span.start)}
                        <button type="button" className="passage-picker__linked-word" aria-expanded={selected?.span.start === span.start}
                          aria-controls={selected?.span.start === span.start ? definitionId : undefined}
                          onClick={() => setSelectedWord(selected?.span.start === span.start
                            ? null : { verseKey: key, span, text: row.text.slice(span.start, span.end) })}>
                          {verseText(row, redLetter, span.start, span.end)}
                        </button>
                      </Fragment>
                    ))}
                    {verseText(row, redLetter, spans.at(-1)?.end ?? 0)}
                  </>}
                  {!notesInMargin && noteButton}
                </span>
              </p>
            ) : <p>Source note only for {row.covers.length > 1 ? "verses" : "verse"} {row.label}.</p>}
            {selectionActions?.address === key && selectionActions.content}
            {selected && wordLinkLanguage && <div className="passage-picker__word-definitions" id={definitionId}>
              <p><strong>{selected.text}</strong></p>
              <LinkedStrongsDefinitions ids={selected.span.ids} language={wordLinkLanguage}
                openVerse={openKjvVerse} inlineOccurrences={wordStudy} />
            </div>}
            {notes.length > 0 && (
              <div className="passage-picker__source-notes" id={notePanelId} hidden={!showNotes}>
                {showNotes && notes.map((note, index) => (
                  <p key={index}>{sourceNoteParts(note.usfm, bookNames).map(({ text, target }, position) => target ? (
                    <button key={position} type="button" className="passage-picker__cross-reference"
                      onClick={() => followCrossReference(target, text.trim())}>{text}</button>
                  ) : text)}</p>
                ))}
              </div>
            )}
          </div>
        </Fragment>;
      })}
    </>
  );
}
