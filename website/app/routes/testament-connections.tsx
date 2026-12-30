import { lazy, Suspense } from "react";
import { PageHeading } from "../shared/PageHeading";
import { DestinationPlaceholder } from "../shared/destination-placeholder";

declare const __SHK_STAGING__: boolean;

const Explorer = (import.meta.env.DEV || __SHK_STAGING__)
  ? lazy(() => import("../shared/scripture/TestamentConnectionsLayout"))
  : null;

export default function TestamentConnections() {
  if (!Explorer) return <DestinationPlaceholder heading="Testament Connections" />;

  return <article className="content-page" data-content-width="wide">
    <title>Testament Connections | Seeking His Kingdom</title>
    <Suspense fallback={<>
      <PageHeading>Testament Connections</PageHeading>
      <p role="status">Loading Testament Connections…</p>
    </>}>
      <Explorer />
    </Suspense>
  </article>;
}
