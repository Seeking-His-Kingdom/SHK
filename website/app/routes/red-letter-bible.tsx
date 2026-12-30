import { lazy, Suspense } from "react";
import { PageHeading } from "../shared/PageHeading";
import { DestinationPlaceholder } from "../shared/destination-placeholder";

declare const __SHK_STAGING__: boolean;

const Reader = (import.meta.env.DEV || __SHK_STAGING__)
  ? lazy(() => import("../shared/scripture/BibleReader"))
  : null;

export default function RedLetterBible() {
  if (!Reader) return <DestinationPlaceholder heading="Red Letter Bible" />;

  return (
    <article className="content-page" data-content-width="standard">
      <title>Red Letter Bible | Seeking His Kingdom</title>
      <Suspense fallback={<>
        <PageHeading>Red Letter Bible</PageHeading>
        <p role="status">Loading the Bible Reader…</p>
      </>}>
        <Reader pageTitle="Red Letter Bible" standalone="words-of-jesus" />
      </Suspense>
    </article>
  );
}
