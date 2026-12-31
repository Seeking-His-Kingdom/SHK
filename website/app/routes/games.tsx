import { lazy, Suspense } from "react";
import { usePreviewLocation } from "../shared/site-map/current";
import { ConfirmedHub } from "../shared/ConfirmedHub";
import { gameHubArt } from "../games/GameHubArt";
import { previews } from "../games/previews";

declare const __SHK_CONTENT__: boolean;

const Children = (import.meta.env.DEV || __SHK_CONTENT__) ? lazy(() => import("../games/ChildrenPreview")) : null;

function GamesPreview() {
  const { search } = usePreviewLocation();
  if (Children) {
    const page = new URLSearchParams(search).get("preview");
    if (page && (page === previews.children.id || Object.values(previews).some(entry =>
      entry.parent_id === previews.children.id && entry.id === page))) {
      return <Suspense fallback={null}><Children page={page} /></Suspense>;
    }
  }
  return <Games />;
}

function Games() {
  return <ConfirmedHub id="games" artwork={gameHubArt} />;
}

export default (import.meta.env.DEV || __SHK_CONTENT__) ? GamesPreview : Games;
