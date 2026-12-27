import { lazy, Suspense } from "react";
import { ConfirmedHub } from "../shared/ConfirmedHub";

declare const __SHK_STAGING__: boolean;

const Preview = (import.meta.env.DEV || __SHK_STAGING__) ? lazy(() => import("../games/GroupGamesPreview")) : null;

export default function GroupGames() {
  if (!Preview) return <ConfirmedHub id="group-games" />;

  return (
    <Suspense fallback={null}>
      <Preview />
    </Suspense>
  );
}
