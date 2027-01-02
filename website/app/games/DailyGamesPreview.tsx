import { useGameRoute, withGameSession } from "./GameRoute";
import { gameCards } from "./GameArt";
import { HubPage } from "../shared/HubPage";
import { gamesFor, previews } from "./previews";
import { lazyGame } from "./lazyGame";

const Scriptle = lazyGame(() => import("./Scriptle").then(m => m.Scriptle));
const TriviaGame = lazyGame(() => import("./TriviaGame").then(m => m.TriviaGame));

const games = gamesFor("daily-games");

export default withGameSession(DailyGamesPreview);

function DailyGamesPreview() {
  const { key, playing, fallback } = useGameRoute(games);
  if (fallback) return fallback;
  if (playing === previews.dailyScriptle) return <Scriptle key={key} dailyEntry />;
  if (playing === previews.dailyTrivia) return <TriviaGame key={key} dailyEntry />;
  return <HubPage heading="Daily Games" groups={[{ id: "daily-games", items: gameCards(games) }]} />;
}
