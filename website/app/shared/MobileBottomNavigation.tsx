import { Link, matchPath, useLocation } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { bottomDestinations } from "./navigation";

export function MobileBottomNavigation() {
  const { pathname } = useLocation();

  return (
    <nav className="mobile-bottom-nav" aria-label="Primary">
      <ul>
        {bottomDestinations.map(({ path, label, icon }) => (
          <li key={path}>
            <Link to={path} aria-label={label} aria-current={matchPath(path, pathname) ? "page" : undefined}>
              <span className="site-header__glyph"><NavigationIcon name={icon} /></span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
