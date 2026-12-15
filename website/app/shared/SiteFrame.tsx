import type { ReactNode } from "react";
import { MobileBottomNavigation } from "./MobileBottomNavigation";
import { SiteHeader } from "./SiteHeader";

export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <div className="site-frame">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader />
      <main className="site-frame__main" id="main-content" tabIndex={-1}>{children}</main>
      <MobileBottomNavigation />
    </div>
  );
}
