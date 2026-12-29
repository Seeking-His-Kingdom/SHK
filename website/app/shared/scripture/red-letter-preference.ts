import { useSyncExternalStore } from "react";

const storageKey = "shk.bible-red-letter";
const preferenceChange = "shk:bible-red-letter-change";
let temporaryPreference: boolean | undefined;

function readPreference() {
  if (temporaryPreference !== undefined) return temporaryPreference;
  try {
    return window.localStorage.getItem(storageKey) !== "off";
  } catch {
    return true;
  }
}

function changePreference(enabled: boolean) {
  try {
    window.localStorage.setItem(storageKey, enabled ? "on" : "off");
    temporaryPreference = undefined;
  } catch {
    temporaryPreference = enabled;
  }
  window.dispatchEvent(new Event(preferenceChange));
}

function subscribe(onChange: () => void) {
  function syncStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) onChange();
  }

  window.addEventListener(preferenceChange, onChange);
  window.addEventListener("storage", syncStorage);
  return () => {
    window.removeEventListener(preferenceChange, onChange);
    window.removeEventListener("storage", syncStorage);
  };
}

function defaultPreference() { return true; }

export function useRedLetterPreference() {
  return [useSyncExternalStore(subscribe, readPreference, defaultPreference), changePreference] as const;
}
