import { useEffect, useRef, useState, type ReactNode } from "react";
import { MobileBottomNavigation } from "./MobileBottomNavigation";
import { DesktopSiteMap } from "./DesktopSiteMap";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { ViewportHelper } from "./ViewportHelper";

declare const __SHK_STAGING__: boolean;

export function SiteFrame({ children }: { children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const content = main.current;
    if (!content) return;

    const measure = () => setShowBackToTop(content.offsetHeight >= window.innerHeight * 1.5);
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <div className="site-frame">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader />
      <DesktopSiteMap />
      <main ref={main} className="site-frame__main" id="main-content" tabIndex={-1}>{children}</main>
      {showBackToTop && (
        <button className="site-frame__back-to-top" type="button" onClick={() => {
          main.current?.focus({ preventScroll: true });
          window.scrollTo({ top: 0, behavior: "instant" });
        }}>
          Back to top
        </button>
      )}
      <SiteFooter />
      <MobileBottomNavigation />
      {(import.meta.env.DEV || __SHK_STAGING__) && <ViewportHelper />}
    </div>
  );
}
