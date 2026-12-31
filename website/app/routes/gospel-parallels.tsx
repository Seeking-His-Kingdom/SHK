import { lazy, Suspense } from "react";
import { PageHeading } from "../shared/PageHeading";
import { DestinationPlaceholder } from "../shared/destination-placeholder";
import { parallelGospelsName } from "../shared/site-map/current";

declare const __SHK_CONTENT__: boolean;

const Comparison = (import.meta.env.DEV || __SHK_CONTENT__)
  ? lazy(() => import("../shared/scripture/GospelParallelsLayout"))
  : null;

export default function GospelParallels() {
  if (!Comparison) return <DestinationPlaceholder heading={parallelGospelsName} />;

  return <article className="content-page" data-content-width="wide">
    <title>{parallelGospelsName + " | Seeking His Kingdom"}</title>
    <Suspense fallback={<>
      <PageHeading>{parallelGospelsName}</PageHeading>
      <p role="status">Loading {parallelGospelsName}…</p>
    </>}>
      <Comparison />
    </Suspense>
  </article>;
}
