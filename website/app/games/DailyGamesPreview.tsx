import { useEffect, useRef } from "react";
import { usePreviewLocation } from "../shared/site-map/current";
import { gameCards } from "./GameArt";
import { HubPage } from "../shared/HubPage";
import { previews } from "./previews";
import { Scriptle } from "./Scriptle";

const game = previews.dailyScriptle;

export default function DailyGamesPreview() {
  const { key, search } = usePreviewLocation();
  const params = new URLSearchParams(search);
  const playing = params.get("preview") === game.id;
  const previous = useRef(playing);
  useEffect(() => {
    if (previous.current === playing) return;
    previous.current = playing;
    const target = playing ? ".game-page h1" : 'a[href="' + game.url + '"]';
    document.querySelector<HTMLElement>("#main-content " + target)?.focus();
  }, [playing]);

  return playing ? <Scriptle key={key} dailyEntry /> :
    <HubPage heading="Daily Games" groups={[{ id: "daily-games", items: gameCards([game]) }]} />;
}
