import { useRef } from "react";
import { Link, matchPath, NavLink, useLocation } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { desktopDestinations, destinations } from "./navigation";
import { MobileSiteMap } from "./MobileSiteMap";
import { DestinationSearch } from "./DestinationSearch";
import { CompactWordmark } from "./CompactWordmark";
import { useHeaderVisibility } from "./useHeaderVisibility";

function AccountLink() {
  return (
    <NavLink className="site-header__link" to={destinations.account.path} end>
      <span className="site-header__glyph"><NavigationIcon name={destinations.account.icon} /></span>
      <span className="site-header__label">{destinations.account.label}</span>
    </NavLink>
  );
}

export function SiteHeader() {
  const { pathname, key } = useLocation();
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  useHeaderVisibility(header, menu, key);

  return (
    <header ref={header} className="site-header">
      <div className="site-header__inner">
        <div className="site-header__utilities site-header__mobile-account">
          <AccountLink />
        </div>
        <Link className="brand" to="/" aria-current={matchPath("/", pathname) ? "page" : undefined}>
          <span className="cross-icon" aria-hidden="true" />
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
          <DestinationSearch key={key} />
          <AccountLink />
          <MobileSiteMap ref={menu} />
        </div>
      </div>
    </header>
  );
}
