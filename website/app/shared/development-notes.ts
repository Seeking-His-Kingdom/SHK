const key = "shk.development.notes.v1";
export const categories = ["General", "Bug", "UI / UX", "Feature idea", "Content"] as const;
export type Category = typeof categories[number];

export interface NoteContext {
  path: string;
  width: number;
  height: number;
  layout: string;
}

export interface Note extends NoteContext {
  id: string;
  created: string;
  category: Category;
  text: string;
  archived: boolean;
}

function validNote(value: unknown): value is Note {
  if (!value || typeof value !== "object") return false;
  const note = value as Note;
  return typeof note.id === "string" && !!note.id &&
    typeof note.text === "string" && !!note.text.trim() &&
    typeof note.created === "string" && Number.isFinite(Date.parse(note.created)) &&
    typeof note.archived === "boolean" && categories.includes(note.category) &&
    typeof note.path === "string" && /^\/[^?#\s]*$/.test(note.path) &&
    Number.isSafeInteger(note.width) && note.width > 0 &&
    Number.isSafeInteger(note.height) && note.height > 0 &&
    (note.layout === "Mobile" || note.layout === "Desktop");
}

export function readNotes() {
  try {
    const raw = localStorage.getItem(key);
    const notes: unknown = raw === null ? [] : JSON.parse(raw);
    if (Array.isArray(notes) && notes.every(validNote) &&
      new Set(notes.map((note) => note.id)).size === notes.length) {
      return { raw, notes };
    }
  } catch {
    // Never replace a damaged or inaccessible collection with an empty one.
  }
  return null;
}

export function saveNotes(previous: string | null, notes: Note[]) {
  const raw = JSON.stringify(notes);
  // Refuse stale edits if another tab has changed this collection.
  if (localStorage.getItem(key) !== previous) {
    throw new Error("Notes changed in another tab. Copy any unsaved text and reopen Notes.");
  }
  localStorage.setItem(key, raw);
  return { raw, notes };
}

export function contextLabel({ path, width, height, layout }: NoteContext) {
  return [path === "/" ? "Home (/)" : path, width + " × " + height,
    (width / height).toFixed(3), layout].join(" · ");
}

export function openNotesText(notes: Note[]) {
  return notes.filter((note) => !note.archived).map((note) =>
    "[" + note.category + "] " + contextLabel(note) + "\n" + note.created + "\n" + note.text
  ).join("\n\n");
}
