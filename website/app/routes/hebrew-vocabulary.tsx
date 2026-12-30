import { lazy, Suspense } from "react";
import { PageHeading } from "../shared/PageHeading";

declare const __SHK_STAGING__: boolean;

const Vocabulary = (import.meta.env.DEV || __SHK_STAGING__)
  ? lazy(() => import("../shared/scripture/GreekVocabulary")) : null;

export default function HebrewVocabularyRoute() {
  return (
    <article className="content-page" data-content-width="standard">
      <title>Hebrew Strong’s Vocabulary | Seeking His Kingdom</title>
      <PageHeading share={!!Vocabulary}>Hebrew Strong’s Vocabulary</PageHeading>
      <Suspense fallback={<p role="status">Loading Hebrew vocabulary…</p>}>
        {Vocabulary ? <Vocabulary language="hebrew" />
          : <div className="content-page__panel"><p>Hebrew Strong’s Vocabulary is unavailable in this build.</p></div>}
      </Suspense>
    </article>
  );
}
