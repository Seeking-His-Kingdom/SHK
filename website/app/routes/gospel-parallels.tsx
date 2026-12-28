import { lazy, Suspense } from "react";
import { PageHeading } from "../shared/PageHeading";
import { DestinationPlaceholder } from "../shared/destination-placeholder";

declare const __SHK_STAGING__: boolean;

const Comparison = (import.meta.env.DEV || __SHK_STAGING__)
  ? lazy(() => import("../shared/scripture/GospelParallelsLayout"))
  : null;

export default function GospelParallels() {
  if (!Comparison) return <DestinationPlaceholder heading="Gospel Parallels" />;

  return <article className="content-page" data-content-width="wide">
    <title>Gospel Parallels | Seeking His Kingdom</title>
    <PageHeading>Gospel Parallels</PageHeading>
    <Suspense fallback={<p role="status">Loading Gospel Parallels…</p>}>
      <Comparison />
    </Suspense>
  </article>;
}
