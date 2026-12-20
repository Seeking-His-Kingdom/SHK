import { useRef } from "react";
import { Link, matchPath, useLocation } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { desktopDestinations } from "./navigation";
import { MobileSiteMap } from "./MobileSiteMap";
import { CompactWordmark } from "./CompactWordmark";
import { useHeaderVisibility } from "./useHeaderVisibility";

export function SiteHeader() {
  const { pathname, key } = useLocation();
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  useHeaderVisibility(header, menu, key);

  return (
    <header ref={header} className="site-header">
      <div className="site-header__inner">
        <Link className="brand" to="/" aria-current={matchPath("/", pathname) ? "page" : undefined}>
          <img src="/branding/shk-cross.webp" width={48} height={48} alt="" />
          <span className="brand__full">Seeking His Kingdom</span>
          <span className="brand__short">
            <CompactWordmark />
            <span className="brand__accessible-name">Seeking His Kingdom (SHK)</span>
          </span>
        </Link>
        <nav className="site-header__nav" aria-label="Primary">
          <ul>
            {desktopDestinations.map(({ path, label, icon }) => (
              <li key={path}>
                <Link className="site-header__link" to={path} aria-current={matchPath(path, pathname) ? "page" : undefined}>
                  <span className="site-header__glyph"><NavigationIcon name={icon} /></span>
                  <span className="site-header__label">{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="site-header__utilities">
          <div className="site-header__utility-list">
            <button type="button" disabled aria-describedby="header-utility-status">
              <NavigationIcon name="search" />
              <span>Search</span>
            </button>
            <button type="button" disabled aria-describedby="header-utility-status">
              <NavigationIcon name="account" />
              <span>Account</span>
            </button>
          </div>
          <span id="header-utility-status">Unavailable</span>
        </div>
        <MobileSiteMap ref={menu} />
      </div>
    </header>
  );
}
