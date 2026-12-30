import { Link, matchPath, useLocation } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { bottomDestinations } from "./navigation";

export function MobileBottomNavigation() {
  const { pathname } = useLocation();

  return (
    <nav className="mobile-bottom-nav" aria-label="Primary">
      <ul>
        {bottomDestinations.map(({ id, path, label, icon }) => {
          const glyph = <span className="site-header__glyph"><NavigationIcon name={icon} /></span>;
          return <li key={id}>
            {path ? (
              <Link to={path} aria-label={label} aria-current={matchPath(path, pathname) ? "page" : undefined}>{glyph}</Link>
            ) : <button type="button" aria-label={label} disabled>{glyph}</button>}
          </li>;
        })}
      </ul>
    </nav>
  );
}
