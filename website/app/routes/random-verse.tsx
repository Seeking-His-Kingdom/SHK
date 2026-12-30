import { lazy, Suspense } from "react";
import { PageHeading } from "../shared/PageHeading";

declare const __SHK_STAGING__: boolean;

const RandomVerseTool = (import.meta.env.DEV || __SHK_STAGING__)
  ? lazy(() => import("../shared/scripture/RandomVerseTool"))
  : null;

export default function RandomVerse() {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>Random Verse | Seeking His Kingdom</title>
      <PageHeading share={!!RandomVerseTool}>Random Verse</PageHeading>
      <Suspense fallback={<p role="status">Loading a verse…</p>}>
        {RandomVerseTool ? <RandomVerseTool /> : (
          <div className="content-page__panel"><p>Verse text is unavailable in this preview.</p></div>
        )}
      </Suspense>
    </article>
  );
}
