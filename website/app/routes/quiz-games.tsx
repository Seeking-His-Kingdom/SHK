import { lazy, Suspense } from "react";
import { ConfirmedHub } from "../shared/ConfirmedHub";

declare const __SHK_STAGING__: boolean;

const Preview = (import.meta.env.DEV || __SHK_STAGING__) ? lazy(() => import("../games/QuizGamesPreview")) : null;

export default function QuizGames() {
  if (!Preview) return <ConfirmedHub id="quiz-games" />;

  return (
    <Suspense fallback={null}>
      <Preview />
    </Suspense>
  );
}
