import { lazy, Suspense } from "react";
import { ConfirmedHub } from "../shared/ConfirmedHub";

declare const __SHK_CONTENT__: boolean;

const Preview = (import.meta.env.DEV || __SHK_CONTENT__) ? lazy(() => import("../games/MiscGamesPreview")) : null;

export default function MiscellaneousGames() {
  if (!Preview) return <ConfirmedHub id="misc-games" />;

  return (
    <Suspense fallback={null}>
      <Preview />
    </Suspense>
  );
}
