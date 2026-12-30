import { useEffect, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { PageHeading } from "./PageHeading";
import { currentSiteMap } from "./site-map/current";

export function DeferredDestination({ id, to, children }: { id: string; to: string; children: ReactNode }) {
  const available = currentSiteMap.some(entry => entry.id === id && entry.url);
  const navigate = useNavigate();
  useEffect(() => {
    if (!available) void navigate(to, { replace: true });
  }, [available, navigate, to]);
  if (available) return children;
  return <>
    <title>Continuing | Seeking His Kingdom</title>
    <meta httpEquiv="refresh" content={"0;url=" + to} />
    <p><Link to={to} replace>Continue</Link></p>
  </>;
}

export function DestinationPlaceholder({ heading }: { heading: string }) {
  return (
    <section>
      <title>{heading + " | Seeking His Kingdom"}</title>
      <PageHeading>{heading}</PageHeading>
      <p>This destination is a placeholder.</p>
    </section>
  );
}
