import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ModalCloseButton, ModalDialog } from "../ModalDialog";
import { TranslationPicker } from "../TranslationPicker";
import { bookName, BookOptions, type PassageCatalog } from "./PassageBookOptions";
import { resolveTranslationSwitch } from "./lookup";
import { getPreviewEdition, previewEditions } from "./preview";
import { parsePassageReference, type PassageReference } from "./preview-references";
import { chapterAddress, parseReaderLocation, passageRequest, readerError, readReaderChapter, requestLocation } from "./reader-location";
import { hasScriptureSearchWords } from "./scripture-text-search";
import { ScriptureSearchResults } from "./ScriptureSearchResults";

export type ReaderControl = { kind: "chapter" }
  | { kind: "edition"; references?: readonly PassageReference[]; devotional?: boolean }
  | { kind: "search"; input?: string; wording?: { query: string; page: number } };

const titles = { chapter: "Choose a passage", edition: "Bible edition", search: "Search by reference" };

export function ReaderModal({ titleId, onClose, children, className = "reader-dialog" }: {
  titleId: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  return <ModalDialog titleId={titleId} onClose={onClose} className={className}>{children}</ModalDialog>;
}

export function ReaderDialog({ control, catalog, passage, edition, editions = previewEditions, singleChapter = false,
  onClose, onOpen, allowWordingSearch = false }: {
  control: ReaderControl;
  catalog: PassageCatalog;
  passage: PassageReference;
  edition: string;
  editions?: typeof previewEditions;
  singleChapter?: boolean;
  onClose: () => void;
  onOpen: (edition: string, passages: readonly PassageReference[]) => void;
  allowWordingSearch?: boolean;
}) {
  const pending = useRef<AbortController | null>(null);
  const headingId = useId();
  const searchInput = useRef<HTMLInputElement>(null);
  const [book, setBook] = useState(passage.book);
  const [chapter, setChapter] = useState(passage.chapter);
  const [chosenEdition, setChosenEdition] = useState(edition);
  const [reference, setReference] = useState(control.kind === "search" ? control.input ?? "" : "");
  const wording = control.kind === "search" ? control.wording : undefined;
  const [textQuery, setTextQuery] = useState(wording?.query ?? "");
  const [textSearch, setTextSearch] = useState(!!wording);
  const [submittedSearch, setSubmittedSearch] = useState(() => wording && hasScriptureSearchWords(wording.query) ? wording : undefined);
  const [message, setMessage] = useState("");
  const [offer, setOffer] = useState<PassageReference | null>(null);
  const [busy, setBusy] = useState(false);
  const example = singleChapter ? (catalog.books.JHN ? "John 1:1" : "Genesis 1:1") : catalog.books.GEN ? "Genesis 1:1; Gen 1:3–5"
    : catalog.books.JHN ? "John 1:1; Jn 1:3–5" : `${bookName(passage.book, catalog)} ${passage.chapter}`;
  const hintId = `${headingId}-reference-hint`;
  const inputId = `${headingId}-search-input`;

  useEffect(() => {
    const request = pending;
    return () => request.current?.abort();
  }, []);

  async function openSelection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    if (control.kind === "chapter") return onOpen(edition, [{ book, chapter }]);
    if (control.kind === "edition" && chosenEdition === edition) return onClose();
    // A devotional checks its scheduled range against the new edition in the reader.
    if (control.kind === "edition" && control.devotional) return onOpen(chosenEdition, [passage]);
    if (offer) return onOpen(chosenEdition, [offer]);
    if (control.kind === "search" && textSearch && allowWordingSearch) {
      if (!hasScriptureSearchWords(textQuery)) {
        setMessage("Enter a word or phrase to search.");
        return;
      }
      setMessage("");
      setSubmittedSearch({ query: textQuery.trim(), page: 1 });
      // Dismiss the touch keyboard when the search was submitted from the input.
      event.currentTarget.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus({ preventScroll: true });
      return;
    }

    const action = new AbortController();
    pending.current = action;
    setBusy(true);
    setMessage("");
    try {
      if (control.kind === "search") {
        const selections: PassageReference[] = [];
        for (const entry of reference.split(";").map(part => part.trim()).filter(Boolean)) {
          const selected = parsePassageReference(entry, catalog.bookNames);
          if (!selected) {
            setMessage(`Couldn’t find “${entry}” in this edition. Check the book name and reference.`);
            return;
          }
          selections.push(selected);
        }
        const first = selections[0];
        if (!first) {
          setMessage("Enter at least one Bible reference.");
          return;
        }
        if (singleChapter && (selections.length > 1 || !catalog.books[first.book]
          || (first.endChapter && first.endChapter !== first.chapter))) {
          setMessage("Choose one chapter covered by both translations, or a verse within it.");
          return;
        }
        if (selections.length > 1) return onOpen(edition, selections);

        const reading = await readReaderChapter(catalog, first);
        if (action.signal.aborted) return;
        if (reading.ok) onOpen(edition, selections);
        else setMessage(readerError(reading.status));
        return;
      }

      const target = await getPreviewEdition(chosenEdition);
      if (action.signal.aborted) return;
      // Repeat a multi-reference lookup in the new edition. Each row handles its own coverage.
      if (control.references) return onOpen(chosenEdition, control.references);
      let result = await resolveTranslationSwitch(catalog.lookup, target.lookup, passageRequest(passage));
      if (!result.ok && result.status === "unavailable-text") {
        result = await resolveTranslationSwitch(catalog.lookup, target.lookup, {
          kind: "chapter", reference: chapterAddress(passage),
        });
      }
      if (action.signal.aborted) return;
      if (!result.ok) {
        setMessage(readerError(result.status));
        return;
      }
      const next = result.value.kind === "equivalent" ? requestLocation(result.value.request)
        : parseReaderLocation(result.value.reference);
      if (!next) {
        setMessage("This passage could not be opened in the selected edition.");
        return;
      }
      if (result.value.kind === "chapter-only" && passage.verse) {
        setOffer(next);
        setMessage(`The verse match is unverified in this edition. You can open ${bookName(next.book, target)} ${next.chapter} with no verse selected.`);
      } else {
        onOpen(chosenEdition, [next]);
      }
    } catch {
      if (!action.signal.aborted) setMessage("This edition could not be loaded. Try again.");
    } finally {
      if (pending.current === action) {
        pending.current = null;
        if (!action.signal.aborted) setBusy(false);
      }
    }
  }

  function changeEdition(next: string) {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
    setChosenEdition(next);
    setOffer(null);
    setMessage("");
  }

  function chooseSearchMode(next: boolean) {
    setTextSearch(next);
    setMessage("");
    if (!next || !submittedSearch) searchInput.current?.focus();
  }

  return (
    <ReaderModal titleId={headingId} onClose={onClose} className={allowWordingSearch ? "reader-dialog reader-dialog--search" : undefined}>
      <form onSubmit={event => void openSelection(event)}>
        <div className="modal-heading">
          <h2 id={headingId}>{allowWordingSearch ? "Search Scripture" : titles[control.kind]}</h2>
          <ModalCloseButton label={control.kind === "search" ? "Close search" : `Close ${control.kind} picker`} onClose={onClose} />
        </div>
        {control.kind === "chapter" && (
          <>
            <label>Book
              <select value={book} onChange={event => {
                const next = event.currentTarget.value;
                setBook(next);
                setChapter(String(catalog.books[next]?.chapters[0]?.number ?? ""));
              }}>
                <BookOptions catalog={catalog} />
              </select>
            </label>
            <label>Chapter
              <select value={chapter} onChange={event => setChapter(event.currentTarget.value)}>
                {catalog.books[book]?.chapters.map(({ number }) => <option key={number}>{number}</option>)}
              </select>
            </label>
          </>
        )}
        {control.kind === "edition" && <TranslationPicker label="Edition" editions={editions}
          value={chosenEdition} onChange={changeEdition} />}
        {control.kind === "edition" && control.references && (
          <p className="reader-dialog__hint">Look up all {control.references.length} references by number. Verse numbering can vary by edition.</p>
        )}
        {control.kind === "search" && <div className="reader-dialog__search">
          {allowWordingSearch && <div className="reader-dialog__search-modes" role="group" aria-label="Search method">
            <button type="button" aria-pressed={!textSearch} disabled={busy} onClick={() => chooseSearchMode(false)}>Reference</button>
            <button type="button" aria-pressed={textSearch} disabled={busy} onClick={() => chooseSearchMode(true)}>Word or phrase (KJV)</button>
          </div>}
          {!allowWordingSearch && <label htmlFor={inputId}>Reference</label>}
          <input id={inputId} ref={searchInput} required autoComplete="off" placeholder={textSearch ? "In the beginning" : example}
            aria-label={allowWordingSearch ? (textSearch ? "Word or phrase (KJV)" : "Reference") : undefined}
            aria-describedby={textSearch ? undefined : hintId} value={textSearch ? textQuery : reference} disabled={busy} onChange={event => {
              (textSearch ? setTextQuery : setReference)(event.currentTarget.value);
              setMessage("");
            }} />
          {allowWordingSearch && <button className="reader-dialog__search-submit" type="submit" disabled={busy}>
            {textSearch ? "Search KJV" : "Open passage"}
          </button>}
          {!textSearch && <p className="reader-dialog__hint" id={hintId}>{singleChapter
            ? "Enter one chapter or verse using KJV numbering." : "Separate multiple references with semicolons."}</p>}
        </div>}
        <p className="reader-dialog__message" role="status">{busy ? "Checking passage…" : message}</p>
        {!allowWordingSearch && <div className="reader-dialog__actions">
          <button type="submit" disabled={busy}>
            {control.kind === "edition" ? (offer ? "Open chapter only" : "Use edition")
              : control.kind === "search" ? "Open passage" : "Open chapter"}
          </button>
        </div>}
      </form>
      {submittedSearch && <ScriptureSearchResults search={submittedSearch} hidden={!textSearch} />}
    </ReaderModal>
  );
}
