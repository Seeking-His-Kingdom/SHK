import { Link, matchPath, useLocation } from "react-router";
import { NavigationIcon } from "./NavigationIcon";

const priorityNavigation = [
  { path: "/daily", label: "Daily", icon: "calendar" },
  { path: "/bible", label: "Bible", icon: "bible" },
  { path: "/tools", label: "Tools", icon: "blocks" },
  { path: "/games", label: "Games", icon: "gamepad" },
  { path: "/literature", label: "Literature", icon: "books" },
  { path: "/testimony-wall", label: "Testimony", icon: "crook" },
  { path: "/about", label: "About", icon: "info" },
] as const;

export function SiteHeader() {
  const { pathname } = useLocation();

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link className="brand" to="/" aria-current={matchPath("/", pathname) ? "page" : undefined}>
          <img src="/branding/shk-cross.webp" width={48} height={48} alt="" />
          <span>Seeking His Kingdom</span>
        </Link>
        <nav className="site-header__nav" aria-label="Primary">
          <ul>
            {priorityNavigation.map(({ path, label, icon }) => (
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
      </div>
    </header>
  );
}
