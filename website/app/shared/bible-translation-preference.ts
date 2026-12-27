const storageKey = "shk.bible-translation";
const preferenceChange = "shk:bible-translation-change";

export const developmentBibleTranslations = [
  { id: "kjv", language: "en", label: "King James Version (KJV)" },
] as const;

type BibleTranslationId = (typeof developmentBibleTranslations)[number]["id"];

export function readBibleTranslationPreference(): BibleTranslationId | null {
  if (typeof window === "undefined") return null;

  try {
    const stored = window.localStorage.getItem(storageKey);
    return developmentBibleTranslations.find(({ id }) => id === stored)?.id ?? null;
  } catch {
    return null;
  }
}

export function setBibleTranslationPreference(preference: BibleTranslationId | null): boolean {
  if (typeof window === "undefined") return false;

  try {
    if (preference === null) {
      window.localStorage.removeItem(storageKey);
    } else {
      window.localStorage.setItem(storageKey, preference);
    }
    window.dispatchEvent(new Event(preferenceChange));
    return true;
  } catch {
    return false;
  }
}

export function subscribeBibleTranslationPreference(onChange: () => void): () => void {
  const syncStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) onChange();
  };
  window.addEventListener(preferenceChange, onChange);
  window.addEventListener("storage", syncStorage);
  return () => {
    window.removeEventListener(preferenceChange, onChange);
    window.removeEventListener("storage", syncStorage);
  };
}
