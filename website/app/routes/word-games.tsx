import { lazy, Suspense } from "react";
import { ConfirmedHub } from "../shared/ConfirmedHub";

declare const __SHK_STAGING__: boolean;

const Preview = (import.meta.env.DEV || __SHK_STAGING__) ? lazy(() => import("../games/WordGamesPreview")) : null;

export default function WordGames() {
  if (!Preview) return <ConfirmedHub id="word-games" />;

  return (
    <Suspense fallback={null}>
      <Preview />
    </Suspense>
  );
}
