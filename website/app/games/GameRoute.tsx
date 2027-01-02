import { useEffect, useRef, useSyncExternalStore, type ComponentType } from "react";
import { Navigate, useParams } from "react-router";
import { NotFoundPage } from "../shared/NotFoundPage";
import { usePreviewLocation } from "../shared/site-map/current";
import { legacyGame, type gamesFor } from "./previews";
import type { Session } from "./gameNavigation";
import { SessionScope } from "./useGameSession";

// The session owner may be above GamePage or inside its play area. Keep
// their shared exit policy local to this route, including in fullscreen.
export function withGameSession(Page: ComponentType) {
  return function GameRoute() {
    const session = useRef<Session>({ progress: "idle", finished: false });
    return <SessionScope value={session}><Page /></SessionScope>;
  };
}

const subscribe = () => () => {};
const browser = () => true;
const prerender = () => false;

export function useGameRoute(games: ReturnType<typeof gamesFor>) {
  const { pathname, search } = usePreviewLocation();
  const { game } = useParams();
  const ready = useSyncExternalStore(subscribe, browser, prerender);
  const path = pathname.replace(/\/$/, "");
  const playing = games.find(entry => entry.url === path);
  const previous = useRef(playing);
  useEffect(() => {
    const from = previous.current;
    previous.current = playing;
    if (from === playing || (playing ?? from)?.parent_id === "childrens-games") return;
    const target = playing ? ".game-page h1" : 'a[href="' + from?.url + '"]';
    document.querySelector<HTMLElement>("#main-content " + target)?.focus();
  }, [playing]);

  // Random deals, timers and local saves only start in the browser. A direct
  // visit still has its own static document, title and navigation trail.
  const legacy = legacyGame(pathname, search);
  const fallback = legacy ? <Navigate replace to={legacy.url} /> :
    game && !playing ? <NotFoundPage /> :
    playing && !ready ? <>
      <title>{playing.name + " | Seeking His Kingdom"}</title>
      <p role="status">Opening {playing.name}…</p>
    </> : null;
  // A deal or a Scripture reader can have its own history entry without
  // restarting the game. Changing games must always start a fresh instance.
  return { playing, key: playing?.id, fallback };
}
