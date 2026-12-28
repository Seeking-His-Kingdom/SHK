import type { MouseEventHandler, ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { isPlainLinkClick, useContextualOrigin } from "./ContextualLink";
import { NavigationIcon } from "./NavigationIcon";
import { currentSiteMap } from "./site-map/current";
import { pageParent } from "./site-map/projection";

export function PageBackLink({ to, title, onClick }: {
  to: string;
  title: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}) {
  const label = "Back to " + title;
  return (
    <Link className="page-back" to={to} aria-label={label} title={label} onClick={onClick}>
      <NavigationIcon name="chevron" />
    </Link>
  );
}

export function PageHeading({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const origin = useContextualOrigin();
  const back = origin ?? pageParent(currentSiteMap, pathname);
  return (
    <div className="page-heading">
      {back && (
        <PageBackLink {...back} onClick={origin ? event => {
          if (!isPlainLinkClick(event)) return;
          event.preventDefault();
          void navigate(-1);
        } : undefined} />
      )}
      <h1>{children}</h1>
    </div>
  );
}
