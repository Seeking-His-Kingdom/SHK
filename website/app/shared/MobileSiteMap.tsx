import { useRef, useState, type RefObject } from "react";
import { NavigationIcon } from "./NavigationIcon";
import { SiteMapNodes } from "./SiteMapNodes";
import { getSiteNavigation, usePreviewLocation } from "./site-map/current";
import { siteMapPath, findSiteMapTrail, toggleSiteMapPath } from "./site-map/trail";

const nodes = getSiteNavigation();

export function MobileSiteMap({ ref }: { ref: RefObject<HTMLDetailsElement | null> }) {
  const pathname = siteMapPath(usePreviewLocation());
  const panel = useRef<HTMLElement>(null);
  const trail = findSiteMapTrail(nodes, pathname);
  const [selection, setSelection] = useState<string[] | null>(null);
  const path = selection ?? trail.slice(0, -1);

  return (
    <details
      ref={ref}
      className="mobile-menu"
      suppressHydrationWarning
      onToggle={(event) => {
        if (event.currentTarget.open) panel.current?.scrollTo(0, 0);
        else setSelection(null);
      }}
    >
      <summary>
        <span className="mobile-menu__open"><NavigationIcon name="menu" />Menu</span>
        <span className="mobile-menu__close"><NavigationIcon name="close" />Close</span>
      </summary>
      <div className="mobile-menu__backdrop" aria-hidden="true" />
      <nav ref={panel} className="mobile-menu__links" aria-labelledby="mobile-map-title">
        <div id="mobile-map-title">Site Map</div>
        <SiteMapNodes nodes={nodes} state={{
          mobile: true,
          expanded: true,
          trail,
          isOpen: (id) => path.includes(id),
          toggleBranch: (id, open, depth) => setSelection(toggleSiteMapPath(path, id, open, depth)),
        }} />
      </nav>
    </details>
  );
}
