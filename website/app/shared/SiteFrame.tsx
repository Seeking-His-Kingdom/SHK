import type { ReactNode } from "react";
import { NavLink } from "react-router";

const priorityNavigation = [
  ["/daily", "Daily"],
  ["/bible", "Bible"],
  ["/tools", "Tools"],
  ["/games", "Games"],
  ["/literature", "Literature"],
  ["/testimony-wall", "Testimony"],
  ["/about", "About"],
] as const;

export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <div className="site-frame">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="site-header__inner">
          <NavLink className="brand" to="/" end>Seeking His Kingdom</NavLink>
          <nav aria-label="Primary">
            <ul>
              {priorityNavigation.map(([path, label]) => (
                <li key={path}>
                  <NavLink to={path} end>{label}</NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main className="site-frame__main" id="main-content" tabIndex={-1}>{children}</main>
    </div>
  );
}
