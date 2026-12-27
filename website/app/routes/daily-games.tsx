import { lazy, Suspense } from "react";
import { ConfirmedHub } from "../shared/ConfirmedHub";

declare const __SHK_STAGING__: boolean;

const Preview = (import.meta.env.DEV || __SHK_STAGING__) ? lazy(() => import("../games/DailyGamesPreview")) : null;

export default function DailyGames() {
  if (!Preview) return <ConfirmedHub id="daily-games" />;
  return <Suspense fallback={null}><Preview /></Suspense>;
}
