import { useLayoutEffect, useRef, useState } from "react";

export function useFullScreen() {
  const page = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);

  function changeView() {
    const el = page.current;
    if (!el) return;
    setExpanded(!expanded);
    // Fit the viewport on every device. On phones also ask to hide browser
    // chrome. Some browsers drop that permission on rotation, so keep the
    // fitted view until the player exits it.
    if (!expanded && window.matchMedia("(pointer: coarse)").matches &&
      document.fullscreenEnabled && !document.fullscreenElement) {
      void el.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
    }
  }

  useLayoutEffect(() => {
    const el = page.current;
    if (!expanded || !el) return;
    const trigger = toggle.current;
    const top = window.scrollY;
    const left = window.scrollX;
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented && !el?.querySelector("dialog[open]")) {
        setExpanded(false);
      }
    }
    document.addEventListener("keydown", escape);
    trigger?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("keydown", escape);
      if (document.fullscreenElement === el) void document.exitFullscreen().catch(() => {});
      if (trigger?.isConnected) {
        trigger.focus({ preventScroll: true });
        window.scrollTo({ top, left, behavior: "instant" });
      }
    };
  }, [expanded]);

  return { page, expanded, toggle, changeView };
}
