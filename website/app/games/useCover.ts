import { useEffect, useEffectEvent, type RefObject } from "react";

// Leaving a private screen covers it without consuming a role or ballot.
export function useCover(panel: RefObject<HTMLElement | null>, onCover: () => void) {
  const cover = useEffectEvent(onCover);
  useEffect(() => {
    function hide() { cover(); }
    function onVisibility() {
      if (document.hidden) cover();
    }
    function onFocus(event: FocusEvent) {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) cover();
    }
    document.addEventListener("focusin", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", hide);
    window.addEventListener("pagehide", hide);
    return () => {
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", hide);
      window.removeEventListener("pagehide", hide);
    };
  }, [panel]);
}
