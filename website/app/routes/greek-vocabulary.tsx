import { lazy, Suspense } from "react";
import { PageHeading } from "../shared/PageHeading";

declare const __SHK_STAGING__: boolean;

const Vocabulary = (import.meta.env.DEV || __SHK_STAGING__)
  ? lazy(() => import("../shared/scripture/GreekVocabulary")) : null;

export default function GreekVocabularyRoute() {
  return (
    <article className="content-page" data-content-width="standard">
      <title>Greek Strong’s Vocabulary | Seeking His Kingdom</title>
      <PageHeading share={!!Vocabulary}>Greek Strong’s Vocabulary</PageHeading>
      <Suspense fallback={<p role="status">Loading Greek vocabulary…</p>}>
        {Vocabulary ? <Vocabulary /> : <div className="content-page__panel"><p>Greek Strong’s Vocabulary is unavailable in this build.</p></div>}
      </Suspense>
    </article>
  );
}
