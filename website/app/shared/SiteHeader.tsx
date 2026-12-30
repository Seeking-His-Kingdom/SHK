import { useRef } from "react";
import { Link, matchPath, useLocation } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { desktopDestinations, destinations } from "./navigation";
import { MobileSiteMap } from "./MobileSiteMap";
import { DestinationSearch } from "./DestinationSearch";
import { CompactWordmark } from "./CompactWordmark";
import { useHeaderVisibility } from "./useHeaderVisibility";

function HeaderShortcut({ destination, pathname }: {
  destination: (typeof destinations)[keyof typeof destinations];
  pathname: string;
}) {
  const { icon, label, path } = destination;
  const content = <>
    <span className="site-header__glyph"><NavigationIcon name={icon} /></span>
    <span className="site-header__label">{label}</span>
  </>;
  return path ? (
    <Link className="site-header__link" to={path} aria-current={matchPath(path, pathname) ? "page" : undefined}>{content}</Link>
  ) : <button className="site-header__link" type="button" disabled>{content}</button>;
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
          <HeaderShortcut destination={destinations.account} pathname={pathname} />
        </div>
        <Link className="brand" to="/" aria-current={matchPath("/", pathname) ? "page" : undefined}>
          <NavigationIcon name="home" />
          <span className="brand__full">Seeking His Kingdom</span>
          <span className="brand__short">
            <CompactWordmark />
            <span className="brand__accessible-name">Seeking His Kingdom (SHK)</span>
          </span>
        </Link>
        <nav className="site-header__nav" aria-label="Primary">
          <ul>
            {desktopDestinations.map((destination) => (
              <li key={destination.id}>
                <HeaderShortcut destination={destination} pathname={pathname} />
              </li>
            ))}
          </ul>
        </nav>
        <div className="site-header__utilities">
          <DestinationSearch key={key} />
          <HeaderShortcut destination={destinations.account} pathname={pathname} />
          <MobileSiteMap ref={menu} />
        </div>
      </div>
    </header>
  );
}
