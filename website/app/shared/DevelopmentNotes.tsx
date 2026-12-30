import { useEffect, useRef, useState } from "react";
import { ModalCloseButton } from "./ModalDialog";
import {
  categories, contextLabel, openNotesText, readNotes, saveNotes,
  type Category, type Note, type NoteContext,
} from "./development-notes";

export interface NotesRequest {
  trigger: HTMLButtonElement;
  context?: NoteContext;
}

export function DevelopmentNotes({ request, onClose }: { request: NotesRequest; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [store, setStore] = useState(readNotes);
  const [editing, setEditing] = useState<Note | null>(null);
  const [adding, setAdding] = useState(!!request.context);
  const [category, setCategory] = useState<Category>("General");
  const [text, setText] = useState("");
  const [archived, setArchived] = useState(false);
  const [message, setMessage] = useState("");
  const [manual, setManual] = useState("");
  const context = editing ?? (adding ? request.context : undefined);
  const dirty = text !== (editing?.text ?? "") || category !== (editing?.category ?? "General");

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => {
      node.close();
      request.trigger.focus({ preventScroll: true });
    };
  }, [request]);

  useEffect(() => {
    (editor.current ?? heading.current)?.focus();
  }, [context, archived]);

  useEffect(() => {
    if (!context || !dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [context, dirty]);

  function dismiss() {
    if (context && dirty && !window.confirm("Discard unsaved changes?")) return;
    if (editing) {
      setEditing(null);
      setMessage("");
    } else {
      onClose();
    }
  }

  function persist(notes: Note[], success: string) {
    if (!store) return false;
    try {
      setStore(saveNotes(store.raw, notes));
      setManual("");
      setMessage(success);
      return true;
    } catch (error) {
      setMessage(error instanceof DOMException
        ? "Not saved. Check browser storage permissions and available space."
        : "Not saved. Notes may have changed in another tab. Copy your draft and reopen Notes.");
      return false;
    }
  }

  function save() {
    if (!context || !store || !text.trim()) return;
    const changes = { category, text: text.trim() };
    const next = editing
      ? store.notes.map((note) => note.id === editing.id ? { ...note, ...changes } : note)
      : [{ ...context, ...changes, created: new Date().toISOString(),
          id: crypto.randomUUID(), archived: false }, ...store.notes];
    if (persist(next, "Note saved.")) {
      setEditing(null);
      setAdding(false);
      setText("");
    }
  }

  async function copyOpen() {
    if (!store) return;
    const output = openNotesText(store.notes);
    try {
      await navigator.clipboard.writeText(output);
      setMessage("Open notes copied.");
      setManual("");
    } catch {
      setManual(output);
      setMessage("Clipboard unavailable. Select and copy the text below.");
    }
  }

  const visible = store?.notes.filter((note) => note.archived === archived) ?? [];
  return (
    <dialog ref={dialog} className="dev-notes" aria-labelledby="dev-notes-title"
      onCancel={(event) => { event.preventDefault(); dismiss(); }}>
      <header className="modal-heading">
        <h2 id="dev-notes-title" ref={heading} tabIndex={-1}>
          {editing ? "Edit Note" : adding ? "Add Note" : "Development Notes"}
        </h2>
        <ModalCloseButton label="Close notes" onClose={dismiss} />
      </header>
      <p className="notes-hint">Saved only in this browser for this site. Anyone using this profile can read notes.
        Clearing site data removes them. Avoid sensitive details.</p>
      {!store ? <p role="alert">Can't read saved notes. No data was changed. Check browser storage and reopen Notes.</p>
        : context ? (
          <form onSubmit={(event) => { event.preventDefault(); save(); }}>
            <label>Category
              <select value={category} onChange={(event) => setCategory(event.target.value as Category)}>
                {categories.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Note
              <textarea ref={editor} required rows={4} value={text} placeholder="What did you notice?"
                onChange={(event) => setText(event.target.value)} />
            </label>
            <p className="notes-meta">{contextLabel(context)}</p>
            <p role="status">{message}</p>
            <div className="notes-actions">
              <button type="button" onClick={dismiss}>Cancel</button>
              <button className="notes-primary" disabled={!text.trim()}>Save Note</button>
            </div>
          </form>
        ) : (
          <>
            <div className="notes-switch">
              {[false, true].map((value) => (
                <button key={String(value)} aria-pressed={archived === value}
                  onClick={() => { setArchived(value); setManual(""); setMessage(""); }}>
                  {value ? "Archived" : "Open"}
                </button>
              ))}
            </div>
            {!archived && visible.length > 0 &&
              <button className="notes-primary" onClick={copyOpen}>Copy Open Notes</button>}
            <p role="status">{message}</p>
            {manual && <textarea aria-label="Open notes to copy" rows={5} readOnly value={manual}
              onFocus={(event) => event.target.select()} />}
            {!visible.length && <p>No {archived ? "archived" : "open"} notes yet.</p>}
            {visible.map((note) => (
              <article key={note.id}>
                <strong>{note.category}</strong>
                <p className="notes-meta">{contextLabel(note)}<br />{new Date(note.created).toLocaleString()}</p>
                <p className="notes-body">{note.text}</p>
                <div className="notes-actions">
                  <button onClick={() => {
                    setMessage(""); setManual(""); setEditing(note);
                    setCategory(note.category); setText(note.text);
                  }}>Edit</button>
                  <button onClick={() => {
                    const next = store.notes.map((item) => item === note ? { ...item, archived: !archived } : item);
                    if (persist(next, archived ? "Note reopened." : "Note archived.")) heading.current?.focus();
                  }}>{archived ? "Reopen" : "Archive"}</button>
                  <button onClick={() => {
                    if (window.confirm("Permanently delete this note?") &&
                      persist(store.notes.filter((item) => item !== note), "Note deleted.")) heading.current?.focus();
                  }}>Delete</button>
                </div>
              </article>
            ))}
          </>
        )}
    </dialog>
  );
}
