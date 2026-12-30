import { useEffect, useRef } from "react";
import { usePreviewLocation } from "../shared/site-map/current";
import { gameCards } from "./GameArt";
import { HubPage } from "../shared/HubPage";
import { gamesFor, previews } from "./previews";
import { lazyGame } from "./lazyGame";

const Scriptle = lazyGame(() => import("./Scriptle").then(m => m.Scriptle));
const TriviaGame = lazyGame(() => import("./TriviaGame").then(m => m.TriviaGame));

const games = gamesFor("daily-games");

export default function DailyGamesPreview() {
  const { key, search } = usePreviewLocation();
  const params = new URLSearchParams(search);
  const playing = games.find(game => game.id === params.get("preview"));
  const previous = useRef(playing);
  useEffect(() => {
    if (previous.current === playing) return;
    const from = previous.current;
    previous.current = playing;
    const target = playing ? ".game-page h1" : 'a[href="' + from?.url + '"]';
    document.querySelector<HTMLElement>("#main-content " + target)?.focus();
  }, [playing]);

  if (playing === previews.dailyScriptle) return <Scriptle key={key} dailyEntry />;
  if (playing === previews.dailyTrivia) return <TriviaGame key={key} dailyEntry />;
  return <HubPage heading="Daily Games" groups={[{ id: "daily-games", items: gameCards(games) }]} />;
}
