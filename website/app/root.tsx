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
import { SiteFrame } from "./shared/SiteFrame";
import { UnavailablePage } from "./shared/Feedback";
import { themeBootstrap } from "./shared/theme";

export function Layout({ children }: { children: ReactNode }) {
  return (
    // The early theme script can add data-theme before React hydrates the root.
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="robots" content="noindex, nofollow" />
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
        <Meta />
        <Links />
      </head>
      <body>
        <SiteFrame>{children}</SiteFrame>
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
  const home = <NavLink to="/" end>Go to Home</NavLink>;
  if (!notFound) return <UnavailablePage heading="Page unavailable">{home}</UnavailablePage>;

  return (
    <section>
      <title>Page not found</title>
      <h1>Page not found</h1>
      {home}
    </section>
  );
}
