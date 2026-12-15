import { useRef } from "react";
import { Link, matchPath, useLocation } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { desktopDestinations, menuDestinations } from "./navigation";
import { useMobileHeaderVisibility } from "./useMobileHeaderVisibility";

export function SiteHeader() {
  const { pathname, key } = useLocation();
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  useMobileHeaderVisibility(header, menu, key);

  return (
    <header ref={header} className="site-header">
      <div className="site-header__inner">
        <Link className="brand" to="/" aria-current={matchPath("/", pathname) ? "page" : undefined}>
          <img src="/branding/shk-cross.webp" width={48} height={48} alt="" />
          <span className="brand__full">Seeking His Kingdom</span>
          <span className="brand__short">
            <span aria-hidden="true">SHK</span>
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
              Search
            </button>
            <button type="button" disabled aria-describedby="header-utility-status">
              <NavigationIcon name="account" />
              Account
            </button>
          </div>
          <span id="header-utility-status">Unavailable</span>
        </div>
        <details ref={menu} className="mobile-menu" suppressHydrationWarning>
          <summary>
            <span className="mobile-menu__open"><NavigationIcon name="menu" />Menu</span>
            <span className="mobile-menu__close"><NavigationIcon name="close" />Close</span>
          </summary>
          <nav className="mobile-menu__links" aria-label="More destinations">
            {menuDestinations.map(({ path, label, icon }) => (
              <Link key={path} to={path} aria-current={matchPath(path, pathname) ? "page" : undefined}>
                <NavigationIcon name={icon} />
                <span>{label}</span>
              </Link>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}
