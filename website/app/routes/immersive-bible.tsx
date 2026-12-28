import { lazy, Suspense } from "react";
import { PageHeading } from "../shared/PageHeading";
import { DestinationPlaceholder } from "../shared/destination-placeholder";

const Reader = import.meta.env.DEV
  ? lazy(() => import("../shared/scripture/BibleReader"))
  : null;

export default function ImmersiveBible() {
  if (!Reader) return <DestinationPlaceholder heading="Immersive Bible" />;

  return (
    <article className="content-page" data-content-width="standard">
      <title>Immersive Bible | Seeking His Kingdom</title>
      <PageHeading>Immersive Bible</PageHeading>
      <Suspense fallback={<p role="status">Loading the Bible Reader…</p>}>
        <Reader />
      </Suspense>
    </article>
  );
}
