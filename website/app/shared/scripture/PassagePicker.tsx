import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import { currentSiteMap } from "../site-map/current";
import { requireDestinationUrl } from "../site-map/projection";
import type { ScriptureVerse } from "./lookup";
import { parsePassageReference } from "./preview-references";
import type { PassageReference } from "./preview-references";
import { sourceNoteParts } from "./source-notes";
import { GreekStrongsPreview } from "./GreekStrongsPreview";
import { getPreviewEdition, previewEditions } from "./preview";

type EditionData = Awaited<ReturnType<typeof getPreviewEdition>>;
type EditionState = { id: string; data: EditionData | null };
type Passage =
  | { status: "loading" }
  | { status: "message"; reference: string; message: string }
  | { status: "ready"; reference: string; verses: readonly ScriptureVerse[] };

const extraNames: ReadonlyMap<string, string> = new Map([
  ["TOB", "Tobit"], ["JDT", "Judith"], ["WIS", "Wisdom"], ["SIR", "Sirach"],
  ["BAR", "Baruch"], ["LJE", "Letter of Jeremiah"], ["S3Y", "Prayer of Azarias"],
  ["SUS", "Susanna"], ["BEL", "Bel and the Dragon"], ["1MA", "1 Maccabees"],
  ["2MA", "2 Maccabees"], ["1ES", "1 Esdras"], ["MAN", "Prayer of Manasseh"],
  ["3MA", "3 Maccabees"], ["4MA", "4 Maccabees"],
]);

function bookName(id: string, catalog: EditionData) {
  if (id === "ESG") return "Esther (Greek)";
  if (id === "DAG") return "Daniel (Greek)";
  return extraNames.get(id) ?? catalog.bookNames.get(id) ?? id;
}

function BookOptions({ catalog }: { catalog: EditionData }) {
  const option = (id: string) => <option key={id} value={id}>{bookName(id, catalog)}</option>;
  const { bookOrder, lookup } = catalog;
  if (lookup.edition !== "grclxx" && lookup.edition !== "lxx2012") return bookOrder.map(option);

  const additional = bookOrder.filter(id => extraNames.has(id));
  const main = bookOrder.filter(id => !extraNames.has(id));
  const ordered = lookup.edition === "grclxx"
    ? main.filter(id => id !== "ESG" && id !== "DAG").flatMap(id => {
      if (id === "EZR") return [id, "ESG"];
      if (id === "EZK") return [id, "DAG"];
      return [id];
    })
    : main;
  return (
    <>
      <optgroup label="Main books">{ordered.map(option)}</optgroup>
      <optgroup label="Additional books">{additional.map(option)}</optgroup>
    </>
  );
}

function verseText({ text, styles = [] }: ScriptureVerse) {
  const italic = styles.filter(span => span.marker === "add" || span.marker === "it");
  if (italic.length === 0) return text;
  const positions = [...new Set([0, text.length, ...italic.flatMap(({ start, end }) => [start, end])])].sort((a, b) => a - b);
  return positions.slice(0, -1).map((start, index) => {
    const end = positions[index + 1] ?? text.length;
    const value = text.slice(start, end);
    return italic.some(span => span.start <= start && span.end >= end)
      ? <em key={start}>{value}</em>
      : value;
  });
}

async function readPassage(catalog: EditionData, selection: PassageReference, heading: string): Promise<Passage> {
  const { book, chapter, verse, endChapter, endVerse } = selection;
  const endLabel = endVerse ? "–" + (endChapter && endChapter !== chapter ? endChapter + ":" : "") + endVerse : "";
  const reference = bookName(book, catalog) + " " + chapter + (verse ? ":" + verse + endLabel : "") + " · " + heading;
  const message = (text: string): Passage => ({ status: "message", reference, message: text });
  const ready = (verses: readonly ScriptureVerse[]): Passage => ({ status: "ready", reference, verses });
  const address = book + "." + chapter;
  if (!verse) {
    const result = await catalog.lookup.getChapter(address);
    if (!result.ok) return message(result.status === "outside-coverage" ? "This chapter is outside this edition’s coverage." : "This chapter could not be loaded.");
    return result.value.verses.length ? ready(result.value.verses) : message("The source has no verse text for this chapter.");
  }

  const start = address + "." + verse;
  const result = endVerse
    ? await catalog.lookup.getRange(start, book + "." + (endChapter ?? chapter) + "." + endVerse)
    : await catalog.lookup.getVerse(start);
  if (result.ok) return ready("verse" in result.value ? [result.value.verse] : result.value.map(value => value.verse));

  if (result.status === "unavailable-text" && result.reason === "note-only") {
    const data = await catalog.lookup.getChapter(address);
    const note = data.ok && data.value.verses.find(row => !row.text && row.covers.includes(verse)
      && (!endVerse || ((!endChapter || endChapter === chapter) && row.covers.includes(endVerse))));
    if (note) return ready([note]);
    return message("This selection includes a note-only verse. Open the chapter or choose the note-only range to see its note.");
  }
  if (result.status === "outside-coverage") return message("This passage is outside this edition’s coverage.");
  if (result.status === "invalid-reference") return message("Enter a verse or a range in reading order.");
  if (result.status === "unavailable-text") return message("This verse has no reading text at that reference in the selected edition.");
  return message("This passage could not be loaded.");
}

export function PassagePicker({ trigger, onClose }: { trigger: HTMLButtonElement; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reading = useRef<HTMLElement>(null);
  const request = useRef(0);
  const cancelPending = useCallback(() => { request.current++; }, []);
  const [editionId, setEditionId] = useState("kjv");
  const [edition, setEdition] = useState<EditionState | null>(null);
  const [book, setBook] = useState("");
  const [chapter, setChapter] = useState("1");
  const [verse, setVerse] = useState("");
  const [typedReference, setTypedReference] = useState("");
  const [passage, setPassage] = useState<Passage | null>(null);
  const [retry, setRetry] = useState(0);
  const active = previewEditions.find(item => item.id === editionId);
  const catalog = edition?.id === editionId ? edition.data : undefined;
  const chapters = catalog?.books[book]?.chapters ?? [];

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => {
      cancelPending();
      node?.close();
      trigger.focus({ preventScroll: true });
    };
  }, [cancelPending, trigger]);

  useEffect(() => {
    let current = true;
    void getPreviewEdition(editionId).then(
      data => {
        if (!current) return;
        setEdition({ id: editionId, data });
        const first = data.bookOrder[0] ?? "";
        setBook(first);
        setChapter(String(data.books[first]?.chapters[0]?.number ?? 1));
      },
      () => { if (current) setEdition({ id: editionId, data: null }); },
    );
    return () => { current = false; };
  }, [editionId, retry]);

  function clearReading() {
    cancelPending();
    setPassage(null);
  }

  async function showPassage(selection: PassageReference, input: string) {
    if (!catalog || !active) return;
    const id = ++request.current;
    setPassage({ status: "loading" });
    try {
      const result = await readPassage(catalog, selection, active.label);
      if (id === request.current) setPassage(result);
    } catch {
      if (id === request.current) setPassage({
        status: "message", reference: input, message: "This passage could not be loaded.",
      });
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!catalog || !chapters.length) return;
    const typed = typedReference.trim();
    const input = typed || book + " " + chapter + (verse.trim() ? ":" + verse.trim() : "");
    const selection = parsePassageReference(input, catalog.bookNames);
    if (selection) {
      void showPassage(selection, input);
      return;
    }
    cancelPending();
    setPassage({
      status: "message", reference: typed || bookName(book, catalog) + " " + chapter,
      message: typed
        ? "Enter a reference like Jn 3:16 or Genesis 1:30–2:3 using a book in this edition."
        : "Enter a verse or a range such as 35h, 1–2, or 35h–35l.",
    });
  }

  function followCrossReference(selection: PassageReference, label: string) {
    if (!catalog) return;
    const { book, chapter, verse, endChapter, endVerse } = selection;
    const end = endVerse ? "–" + (endChapter && endChapter !== chapter ? endChapter + ":" : "") + endVerse : "";
    setBook(book);
    setChapter(chapter);
    setVerse((verse ?? "") + end);
    setTypedReference("");
    reading.current?.focus({ preventScroll: true });
    void showPassage(selection, label);
  }

  return (
    <dialog ref={dialog} className="passage-picker" aria-labelledby="passage-picker-title" onClose={onClose}>
      <header>
        <h2 id="passage-picker-title">Scripture Preview</h2>
        <button type="button" onClick={onClose}>Close</button>
      </header>
      <div className="passage-picker__body">
        <form onSubmit={submit}>
          <label>Edition
            <select value={editionId} onChange={(event) => {
              clearReading();
              setEdition(null);
              setEditionId(event.currentTarget.value);
              setVerse("");
            }}>
              {previewEditions.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          {catalog ? (
            <>
              <label>Book
                <select value={book} onChange={(event) => {
                  const next = event.currentTarget.value;
                  clearReading();
                  setTypedReference("");
                  setBook(next);
                  setChapter(String(catalog.books[next]?.chapters[0]?.number ?? 1));
                  setVerse("");
                }}>
                  <BookOptions catalog={catalog} />
                </select>
              </label>
              {editionId === "grclxx" && book === "EZR" && <p className="passage-picker__hint">This edition includes Nehemiah in Ezra.</p>}
              <div className="passage-picker__address">
                <label>Chapter
                  <select value={chapter} onChange={(event) => {
                    clearReading();
                    setTypedReference("");
                    setChapter(event.currentTarget.value);
                    setVerse("");
                  }}>
                    {chapters.map(item => <option key={item.number}>{item.number}</option>)}
                  </select>
                </label>
                <label>Verse or range (optional)
                  <input value={verse} placeholder="e.g. 1–2" autoComplete="off" onChange={(event) => {
                    clearReading();
                    setTypedReference("");
                    setVerse(event.currentTarget.value);
                  }} />
                </label>
              </div>
              <label>Or enter a reference
                <input value={typedReference} placeholder="e.g. Jn 3:16" autoComplete="off" onChange={(event) => {
                  clearReading();
                  setTypedReference(event.currentTarget.value);
                }} />
              </label>
              <button type="submit">Read passage</button>
            </>
          ) : catalog === null ? (
            <div role="status">This edition could not be loaded. <button type="button" onClick={() => {
              setEdition(null);
              setRetry(value => value + 1);
            }}>Retry</button></div>
          ) : <p role="status">Loading books…</p>}
        </form>
        <p><Link to={requireDestinationUrl(currentSiteMap, "sources-and-attributions") + "#" + editionId} onClick={onClose}>
          Sources and Attributions
        </Link></p>
        <GreekStrongsPreview />
        <section ref={reading} tabIndex={-1} className="passage-picker__reading" aria-label="Passage" aria-live="polite">
          {passage?.status === "loading" && <p>Loading passage…</p>}
          {passage && passage.status !== "loading" && <h3>{passage.reference}</h3>}
          {passage?.status === "message" && <p>{passage.message}</p>}
          {passage?.status === "ready" && passage.verses.map(row => (
            <div key={row.label} className="passage-picker__verse">
              {row.text ? (
                <p lang={active?.language} dir={active?.direction === "rtl" ? "rtl" : "ltr"}><bdi>{row.label}</bdi> {verseText(row)}</p>
              ) : <p>Verses {row.label} contain a source note only.</p>}
              {!!row.notes?.length && (
                <details open={!row.text}>
                  <summary>{row.notes.length === 1 ? "Source note" : "Source notes"}</summary>
                  {catalog && row.notes.map((note, index) => (
                    <p key={index}>{sourceNoteParts(note.usfm, catalog.bookNames).map(({ text, target }, position) => target ? (
                      <button key={position} type="button" className="passage-picker__cross-reference"
                        onClick={() => followCrossReference(target, text.trim())}>{text}</button>
                    ) : text)}</p>
                  ))}
                </details>
              )}
            </div>
          ))}
        </section>
      </div>
    </dialog>
  );
}
