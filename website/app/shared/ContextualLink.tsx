import { useSyncExternalStore, type ComponentProps, type MouseEvent } from "react";
import { createPath, Link, useLocation, useResolvedPath } from "react-router";
import { currentSiteMap } from "./site-map/current";

const scrollPositions = new Map<string, number>();
const subscribe = () => () => {};
const emptyState = () => null;

export function rememberContextualScroll(key: string) {
  scrollPositions.delete(key);
  scrollPositions.set(key, window.scrollY);
  if (scrollPositions.size > 16) {
    const oldest = scrollPositions.keys().next();
    if (!oldest.done) scrollPositions.delete(oldest.value);
  }
}

function pagePath(pathname: string) {
  return pathname.replace(/\/+$/, "").toLowerCase() || "/";
}

export function isPlainLinkClick(event: MouseEvent<HTMLAnchorElement>) {
  return !event.defaultPrevented && event.button === 0
    && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}

export function useContextualOrigin() {
  const location = useLocation();
  const state: unknown = useSyncExternalStore(subscribe, () => location.state, emptyState);
  if (!state || typeof state !== "object" || !("contextualOrigin" in state)) return null;
  const origin = state.contextualOrigin;
  if (!origin || typeof origin !== "object" || !("to" in origin) || !("title" in origin)) return null;
  if (typeof origin.to !== "string" || !origin.to.startsWith("/") || origin.to.startsWith("//")
    || origin.to.includes("\\") || typeof origin.title !== "string") return null;
  return { to: origin.to, title: origin.title };
}

// ScrollRestoration runs at route mount. An asynchronous page can restore this
// position again once its content gives the document its full height.
export function takeContextualScroll(key: string) {
  const position = scrollPositions.get(key);
  scrollPositions.delete(key);
  return position;
}

/** Use for internal references and utility links that interrupt another page. */
export function ContextualLink({ to, returnLabel, onClick, ...linkProps }: {
  to: string;
  returnLabel?: string;
} & Pick<ComponentProps<typeof Link>, "children" | "onClick" | "aria-label" | "className">) {
  const location = useLocation();
  const destination = useResolvedPath(to);
  const originPath = pagePath(location.pathname);
  const isNewPage = originPath !== pagePath(destination.pathname);
  const title = returnLabel ?? currentSiteMap.find(entry => entry.url && pagePath(entry.url) === originPath)?.name
    ?? "previous page";
  const state = isNewPage ? { contextualOrigin: { to: createPath(location), title } } : location.state;

  return <Link {...linkProps} to={to} state={state} onClick={event => {
    onClick?.(event);
    if (!isNewPage || !isPlainLinkClick(event)) return;
    rememberContextualScroll(location.key);
  }} />;
}
