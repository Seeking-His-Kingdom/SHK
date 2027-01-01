import { useSyncExternalStore } from "react";
import { centralDay } from "./daily-date";

function subscribeToDate(onChange: () => void) {
  const interval = window.setInterval(onChange, 60_000);
  window.addEventListener("focus", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(interval);
    window.removeEventListener("focus", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

// Resolve after hydration so a prerender never freezes the calendar at build time.
export function useDailyDate(enabled = true) {
  return useSyncExternalStore(enabled ? subscribeToDate : () => () => {}, enabled ? centralDay : () => null, () => null);
}
