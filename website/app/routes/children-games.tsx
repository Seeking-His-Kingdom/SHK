import { lazy, Suspense } from "react";
import { gamesFor, previews } from "../games/previews";
import { useGameRoute, withGameSession } from "../games/GameRoute";

const games = gamesFor(previews.children.id);
const Children = lazy(() => import("../games/ChildrenPreview"));

export default withGameSession(ChildrenGames);

function ChildrenGames() {
  const { playing, fallback } = useGameRoute(games);
  if (fallback) return fallback;
  return <Suspense fallback={null}><Children page={playing?.id ?? previews.children.id} /></Suspense>;
}
