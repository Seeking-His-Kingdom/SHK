import { lazy, Suspense } from "react";
import { PageHeading } from "../shared/PageHeading";

declare const __SHK_STAGING__: boolean;

const ScsTool = (import.meta.env.DEV || __SHK_STAGING__)
  ? lazy(() => import("../shared/scripture/ScsTool")) : null;

export default function StrongsSearch() {
  return (
    <article className="content-page" data-content-width="standard">
      <title>Strong’s Concordance Search | Seeking His Kingdom</title>
      <PageHeading share={!!ScsTool}>Strong’s Concordance Search</PageHeading>
      <Suspense fallback={<p role="status">Loading the concordance…</p>}>
        {ScsTool ? <ScsTool /> : <div className="content-page__panel"><p>Strong’s Concordance Search is unavailable in this build.</p></div>}
      </Suspense>
    </article>
  );
}
