import { Navigate } from "react-router";
import { usePreviewLocation } from "../shared/site-map/current";
import { ConfirmedHub } from "../shared/ConfirmedHub";
import { gameHubArt } from "../games/GameHubArt";
import { legacyGame } from "../games/previews";

declare const __SHK_CONTENT__: boolean;

function GamesPreview() {
  const { pathname, search } = usePreviewLocation();
  const game = legacyGame(pathname, search);
  return game ? <Navigate replace to={game.url} /> : <Games />;
}

function Games() {
  return <ConfirmedHub id="games" artwork={gameHubArt} />;
}

export default (import.meta.env.DEV || __SHK_CONTENT__) ? GamesPreview : Games;
