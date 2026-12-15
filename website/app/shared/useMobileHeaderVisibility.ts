import { useEffect, useRef, type RefObject } from "react";

// Keep this in sync with the mobile layout query in site.css.
const mobileLayout = "(max-width: 62rem), (orientation: portrait) and (max-width: 80rem)";

export function useMobileHeaderVisibility(
  headerRef: RefObject<HTMLElement | null>,
  menuRef: RefObject<HTMLDetailsElement | null>,
  locationKey: string,
) {
  const previousLocation = useRef(locationKey);

  useEffect(() => {
    const header = headerRef.current;
    const menu = menuRef.current;
    const summary = menu?.querySelector("summary");
    if (!header || !menu || !summary) return;

    const mobile = window.matchMedia(mobileLayout);
    let lastY = Math.max(0, window.scrollY);
    let travel = 0;
    let lastFocused = document.activeElement;

    function reveal() {
      header!.removeAttribute("data-scroll-hidden");
      lastY = Math.max(0, window.scrollY);
      travel = 0;
    }

    function closeMenu(restoreFocus: boolean) {
      if (!menu!.open) return;
      if (restoreFocus) summary!.focus({ preventScroll: true });
      menu!.open = false;
      reveal();
    }

    function onScroll() {
      const y = Math.max(0, window.scrollY);
      if (y <= 0 || menu!.open || header!.contains(document.activeElement)) {
        reveal();
        return;
      }

      const delta = y - lastY;
      lastY = y;
      if (delta === 0) return;
      travel = Math.sign(travel) === Math.sign(delta) ? travel + delta : delta;

      if (travel >= 32 && y >= header!.offsetHeight) {
        header!.setAttribute("data-scroll-hidden", "");
      } else if (travel <= -16) {
        header!.removeAttribute("data-scroll-hidden");
      }
    }

    function onFocus(event: FocusEvent) {
      if (!(event.target instanceof Element)) return;
      lastFocused = event.target;
      if (header!.contains(event.target)) reveal();
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && menu!.open) {
        event.preventDefault();
        closeMenu(true);
      }
    }

    function onLayout() {
      const displaced = lastFocused instanceof HTMLElement && lastFocused !== document.body &&
        lastFocused.closest(".site-header, .mobile-bottom-nav") &&
        lastFocused.getClientRects().length === 0 &&
        (document.activeElement === document.body || document.activeElement === lastFocused);

      if (!mobile.matches) closeMenu(false);
      if (displaced) header!.querySelector<HTMLAnchorElement>(".brand")?.focus({ preventScroll: true });
      reveal();
    }

    function updateLayout() {
      window.removeEventListener("scroll", onScroll);
      if (mobile.matches) window.addEventListener("scroll", onScroll, { passive: true });
      onLayout();
    }

    const observer = new ResizeObserver(() => {
      document.documentElement.style.setProperty("--mobile-header-clearance", `${header.offsetHeight}px`);
    });
    observer.observe(header);
    if (previousLocation.current !== locationKey) {
      closeMenu(mobile.matches && menu.contains(document.activeElement));
      previousLocation.current = locationKey;
    }
    updateLayout();
    mobile.addEventListener("change", updateLayout);
    window.addEventListener("resize", onLayout);
    document.addEventListener("focusin", onFocus, true);
    document.addEventListener("keydown", onKey);

    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--mobile-header-clearance");
      mobile.removeEventListener("change", updateLayout);
      window.removeEventListener("resize", onLayout);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("focusin", onFocus, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [headerRef, menuRef, locationKey]);
}
