import type { MouseEventHandler } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { isPlainLinkClick, useContextualOrigin } from "./ContextualLink";
import { NavigationIcon } from "./NavigationIcon";
import { ShareLinkButton } from "./ShareLinkButton";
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

export function PageHeading({ children, parent, share }: {
  children: string;
  parent?: { to: string; title: string };
  share?: boolean | { path: string; title?: string; label?: string };
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const origin = useContextualOrigin();
  // Some preview hubs share their parent’s path and differ only by query.
  const back = origin ?? parent ?? pageParent(currentSiteMap, pathname);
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
      {share && <ShareLinkButton compact path={share === true ? pathname : share.path}
        title={share === true ? children : share.title ?? children} label={share === true ? undefined : share.label} />}
    </div>
  );
}
