import { useEffect, useRef, type RefObject } from "react";

// Keep this in sync with the mobile layout query in site.css.
export const mobileLayout = "(max-width: 62rem), (orientation: portrait) and (max-width: 80rem)";

export function useHeaderVisibility(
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
    let layoutWidth = window.innerWidth;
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
      if (!menu!.contains(event.target)) closeMenu(false);
      if (header!.contains(event.target)) reveal();
    }

    function onClick(event: MouseEvent) {
      const target = event.target;
      if (!menu!.open || !(target instanceof Element) || summary!.contains(target)) return;
      if (target.closest(".mobile-menu__links")) {
        if (!target.closest("a")) return;
        closeMenu(false);
        document.getElementById("main-content")?.focus({ preventScroll: true });
        return;
      }
      closeMenu(menu!.contains(target) || document.activeElement === document.body);
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && menu!.open) {
        event.preventDefault();
        closeMenu(true);
      }
    }

    function onResize() {
      // Retracting browser controls can resize the viewport mid-scroll.
      if (window.innerWidth === layoutWidth) return;
      layoutWidth = window.innerWidth;
      onLayout();
    }

    function onLayout() {
      const displaced = lastFocused instanceof HTMLElement && lastFocused !== document.body &&
        lastFocused.closest(".site-header, .mobile-bottom-nav, .site-map") &&
        lastFocused.getClientRects().length === 0 &&
        (document.activeElement === document.body || document.activeElement === lastFocused);

      if (!mobile.matches) closeMenu(false);
      if (displaced) header!.querySelector<HTMLAnchorElement>(".brand")?.focus({ preventScroll: true });
      reveal();
    }

    function measureHeader() {
      document.documentElement.style.setProperty("--site-header-clearance", `${header!.offsetHeight}px`);
    }

    const observer = new ResizeObserver(measureHeader);
    observer.observe(header);
    if (previousLocation.current !== locationKey) {
      closeMenu(mobile.matches && menu.contains(document.activeElement));
      previousLocation.current = locationKey;
    }
    measureHeader();
    onLayout();
    window.addEventListener("scroll", onScroll, { passive: true });
    mobile.addEventListener("change", onLayout);
    window.addEventListener("resize", onResize);
    document.addEventListener("focusin", onFocus, true);
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);

    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--site-header-clearance");
      mobile.removeEventListener("change", onLayout);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("focusin", onFocus, true);
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [headerRef, menuRef, locationKey]);
}
