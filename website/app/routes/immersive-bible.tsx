import { lazy, Suspense } from "react";
import { PageHeading } from "../shared/PageHeading";
import { DestinationPlaceholder } from "../shared/destination-placeholder";

declare const __SHK_CONTENT__: boolean;

const Reader = (import.meta.env.DEV || __SHK_CONTENT__)
  ? lazy(() => import("../shared/scripture/BibleReader").then(module => ({ default: module.ImmersiveBibleReader })))
  : null;

export default function ImmersiveBible() {
  if (!Reader) return <DestinationPlaceholder heading="Immersive Bible" />;

  return (
    <article className="content-page" data-content-width="standard">
      <title>Immersive Bible | Seeking His Kingdom</title>
      <Suspense fallback={<>
        <PageHeading>Immersive Bible</PageHeading>
        <p role="status">Loading the Bible Reader…</p>
      </>}>
        <Reader />
      </Suspense>
    </article>
  );
}
