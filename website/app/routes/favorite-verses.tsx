import { lazy, Suspense } from "react";
import { PageHeading } from "../shared/PageHeading";
import { DestinationPlaceholder } from "../shared/destination-placeholder";
import { favoriteVersesName } from "../shared/site-map/current";

declare const __SHK_STAGING__: boolean;

const Reader = (import.meta.env.DEV || __SHK_STAGING__)
  ? lazy(() => import("../shared/scripture/BibleReader"))
  : null;

export default function FavoriteVerses() {
  if (!Reader) return <DestinationPlaceholder heading={favoriteVersesName} />;
  return <article className="content-page" data-content-width="standard">
    <title>{favoriteVersesName + " | Seeking His Kingdom"}</title>
    <Suspense fallback={<>
      <PageHeading>{favoriteVersesName}</PageHeading>
      <p role="status">Loading favorite verses…</p>
    </>}>
      <Reader pageTitle={favoriteVersesName} standalone="favorite-verses" />
    </Suspense>
  </article>;
}
