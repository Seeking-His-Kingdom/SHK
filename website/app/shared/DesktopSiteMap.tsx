import { useEffect, useId, useRef, useState } from "react";
import { useLocation } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { SiteMapNodes } from "./SiteMapNodes";
import { getSiteNavigation } from "./site-map/current";
import type { NavigationNode } from "./site-map/projection";
import { mobileLayout } from "./useHeaderVisibility";
import { findSiteMapTrail } from "./site-map/trail";

const navigation = getSiteNavigation();
const noOverrides: ReadonlyMap<string, boolean> = new Map();

export function DesktopSiteMap({ nodes = navigation }: { nodes?: readonly NavigationNode[] }) {
  const { pathname } = useLocation();
  const listId = useId();
  const rail = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<"auto" | "open" | "closed">("auto");
  const [hovered, setHovered] = useState(false);
  const [focusHeld, setFocusHeld] = useState(false);
  const expanded = mode === "open" || (mode === "auto" && (hovered || focusHeld));
  const [branchState, setBranchState] = useState({ pathname, overrides: noOverrides });
  const resetBranches = branchState.pathname !== pathname ||
    (!expanded && branchState.overrides.size > 0);
  if (resetBranches) setBranchState({ pathname, overrides: noOverrides });

  function toggleBranch(id: string, open: boolean) {
    if (!expanded) {
      setMode("open");
      setFocusHeld(true);
    }
    const overrides = new Map(resetBranches ? noOverrides : branchState.overrides);
    overrides.set(id, open);
    setBranchState({ pathname, overrides });
  }

  // Only the panel width is dynamic. The footer covers the rail backing
  // in normal document flow, so scrolling never needs a JS measurement.
  useEffect(() => {
    const panel = list.current;
    const frame = rail.current?.closest<HTMLElement>(".site-frame");
    if (!panel || !frame) return;
    const observer = new ResizeObserver(() => {
      const width = panel.getBoundingClientRect().width;
      if (width) frame.style.setProperty("--rail-width", width + "px");
      else frame.style.removeProperty("--rail-width");
    });
    observer.observe(panel, { box: "border-box" });
    return () => {
      observer.disconnect();
      frame.style.removeProperty("--rail-width");
    };
  }, []);

  useEffect(() => {
    if (!expanded) return;
    function onEscape(event: KeyboardEvent) {
      const panel = rail.current;
      if (event.defaultPrevented || event.key !== "Escape" || !panel?.getClientRects().length) return;
      if (panel.contains(document.activeElement)) toggle.current?.focus({ preventScroll: true });
      setFocusHeld(false);
      setMode(hovered ? "closed" : "auto");
      event.preventDefault();
    }
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [expanded, hovered]);

  useEffect(() => {
    const mobile = window.matchMedia(mobileLayout);
    function resetOnMobile() {
      if (!mobile.matches) return;
      setMode("auto");
      setHovered(false);
      setFocusHeld(false);
    }
    mobile.addEventListener("change", resetOnMobile);
    return () => mobile.removeEventListener("change", resetOnMobile);
  }, []);

  if (nodes.length === 0) return null;

  return (
    <nav
      className="site-map"
      aria-label="Site Map"
      ref={rail}
      data-expanded={expanded}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        setHovered(false);
        // A mouse click focuses the link or disclosure without pinning the rail.
        if (!event.currentTarget.querySelector(":focus-visible")) setFocusHeld(false);
        setMode((previous) => previous === "closed" ? "auto" : previous);
      }}
      onFocus={() => {
        if (expanded) setFocusHeld(true);
      }}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setFocusHeld(false);
      }}
    >
      <div className="site-map__corner">
        <button
          type="button"
          ref={toggle}
          className="site-map__toggle"
          aria-label={mode === "open" ? "Close Menu" : expanded ? "Pin Menu" : "Menu"}
          aria-controls={listId}
          aria-expanded={expanded}
          onClick={() => {
            setFocusHeld(false);
            setMode(mode === "open" ? (hovered ? "closed" : "auto") : "open");
          }}
        >
          <NavigationIcon name={mode === "open" ? "close" : "menu"} />
          {mode === "open" ? "Close" : "Menu"}
        </button>
      </div>
      <div id={listId} ref={list} className="site-map__scroll">
        <SiteMapNodes nodes={nodes} state={{
          expanded,
          trail: findSiteMapTrail(nodes, pathname),
          isOpen: (id, ancestor) => resetBranches ? ancestor : branchState.overrides.get(id) ?? ancestor,
          toggleBranch,
        }} />
      </div>
    </nav>
  );
}
