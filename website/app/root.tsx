import type { ReactNode } from "react";
import {
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
} from "react-router";
import type { Route } from "./+types/root";
import "./shared/site.css";
import { themeBootstrap } from "./shared/theme";

const priorityNavigation = [
  ["/daily", "Daily"],
  ["/bible", "Bible"],
  ["/tools", "Tools"],
  ["/games", "Games"],
  ["/literature", "Literature"],
  ["/testimony-wall", "Testimony"],
  ["/about", "About"],
] as const;

export function Layout({ children }: { children: ReactNode }) {
  return (
    // The early theme script can add data-theme before React hydrates the root.
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
        <Meta />
        <Links />
      </head>
      <body>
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
        <main id="main-content" tabIndex={-1}>{children}</main>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function Root() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <section>
      <title>{notFound ? "Page not found" : "Page unavailable"}</title>
      <h1>{notFound ? "Page not found" : "Page unavailable"}</h1>
      <NavLink to="/" end>Go to Home</NavLink>
    </section>
  );
}
