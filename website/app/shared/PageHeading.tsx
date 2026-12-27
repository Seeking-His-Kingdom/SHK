import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { currentSiteMap } from "./site-map/current";
import { pageParent } from "./site-map/projection";

export function PageBackLink({ to, title }: { to: string; title: string }) {
  const label = "Back to " + title;
  return (
    <Link className="page-back" to={to} aria-label={label} title={label}>
      <NavigationIcon name="chevron" />
    </Link>
  );
}

export function PageHeading({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const parent = pageParent(currentSiteMap, pathname);
  return (
    <div className="page-heading">
      {parent && <PageBackLink {...parent} />}
      <h1>{children}</h1>
    </div>
  );
}
